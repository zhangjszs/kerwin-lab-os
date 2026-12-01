import {cachedEntry} from './snapshot-cache.mjs';
import {collectActivity} from './github-activity.mjs';
import {githubHttpError} from './github-http.mjs';
import {readFile,writeFile,rename} from 'node:fs/promises';
const path=new URL('../public/github-snapshot.json',import.meta.url);
const projects=JSON.parse(await readFile(new URL('../src/registry/projects.json',import.meta.url),'utf8'));
const previous=await readFile(path,'utf8').then(JSON.parse).catch(()=>({entries:[]}));
if(process.env.SNAPSHOT_PREVIOUS_URL){try{const r=await fetch(process.env.SNAPSHOT_PREVIOUS_URL,{signal:AbortSignal.timeout(10000)});if(r.ok){const p=await r.json();if(Array.isArray(p.entries))previous.entries=p.entries;}}catch{console.warn('Previous deployed snapshot unavailable');}}
const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'kerwin-lab-os-snapshot'};
if(process.env.GITHUB_TOKEN)headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
async function fetchApi(path,allow404=false){const r=await fetch('https://api.github.com'+path,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});if(allow404&&r.status===404)return null;if(!r.ok)throw await githubHttpError(r);return r.json();}
async function fetchPublic(path){const publicHeaders={...headers};delete publicHeaders.Authorization;const r=await fetch('https://api.github.com'+path,{headers:publicHeaders,redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw await githubHttpError(r);return r.json();}
const entries=[];
// Only publish known fields from a previous snapshot after this run verifies public visibility.

for(const repo of new Set(projects.map(p=>p.repo).filter(Boolean))){if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw new Error('Invalid repository name');let confirmedPublic=false;try{
 const info=await fetchApi('/repos/'+repo);if(info.private||info.visibility!=='public'){entries.push({repo,status:'unavailable'});continue;}confirmedPublic=true;
 const old=Array.isArray(previous?.entries)?previous.entries.find(x=>x?.repo===repo):null;
 const [commits,release,activity]=await Promise.all([fetchApi('/repos/'+repo+'/commits?per_page=1'),fetchApi('/repos/'+repo+'/releases/latest',true),collectActivity(repo,info,old?.activity,fetchPublic)]);const c=commits[0];
 entries.push({repo,status:'ok',fetchedAt:new Date().toISOString(),stars:info.stargazers_count,activity,release:release?.tag_name??null,commit:c?{sha:c.sha,message:c.commit.message,date:c.commit.committer.date,url:c.html_url}:null});
}catch(e){console.warn(repo+': '+e.message);const old=cachedEntry(repo,Array.isArray(previous?.entries)?previous.entries.find(x=>x?.repo===repo):null,confirmedPublic,e);entries.push(old??{repo,status:'unavailable'});}}
await writeFile(new URL('../public/github-snapshot.json.tmp',import.meta.url),JSON.stringify({generatedAt:new Date().toISOString(),entries},null,2)+'\n');await rename(new URL('../public/github-snapshot.json.tmp',import.meta.url),path);
console.log('Snapshot: '+entries.map(e=>e.repo+' '+e.status).join(', '));
