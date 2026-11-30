import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=path=>readFile(path,'utf8');
const json=async path=>JSON.parse(await read(path));
const keys=await json('src/core/messages.en.json');
const locales=['zh-CN','zh-TW','ja','ko','de','fr','es','ru'];
const problems=[];
const placeholders=text=>[...text.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
assert.equal(new Set(keys).size,keys.length,'Duplicate source messages');
for(const locale of locales){
 const path=locale==='zh-CN'?'src/core/zh-CN.json':'src/core/locales/'+locale+'.json';
 const pack=await json(path);
 for(const key of keys){if(typeof pack[key]!=='string'||!pack[key].trim())problems.push(locale+': missing '+key);else if(placeholders(key)!==placeholders(pack[key]))problems.push(locale+': invalid placeholders '+key)}
 for(const key of Object.keys(pack))if(!keys.includes(key))problems.push(locale+': obsolete '+key);
}
const notes=['architecture','physics','robotics'];
const sourceHashes=await json('src/content/translation-sources.json');
const blobHash=text=>createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0').update(text).digest('hex');
const links=text=>[...text.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]).sort().join('\n');
for(const id of notes){
 const source=await read('src/content/'+id+'.mdx');
 if(sourceHashes[id]!==blobHash(source))problems.push(id+': English source changed; review all note translations and refresh source hash');
 for(const locale of locales){
  const path='src/content/'+id+'.'+locale+'.mdx';
  try{const text=await read(path);if(!text.trim()||!text.startsWith('# '))problems.push(path+': empty or missing title');if(links(text)!==links(source))problems.push(path+': source links changed')}catch{problems.push(path+': missing translation')}
 }
}
// Check literal calls and public project copy, not technical names/URLs.
const allowed=new Set([...keys,'SimulationResult','Astro','GitHub Pages','Cloudflare Worker']); // invariant technical identifiers
const check=(key,where)=>{if(!allowed.has(key))problems.push(where+': missing source message '+key)};
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+entry.name;if(entry.isDirectory())await walk(path);else if(/\.tsx?$/.test(path)){const source=await read(path);for(const m of source.matchAll(/\bt\(\s*(["'])(.*?)\1\s*[,)]/g))check(m[2],path)}}}
await walk('src');
const projects=await json('src/registry/projects.json');
for(const p of projects){for(const text of [p.subtitle,p.description,p.category,p.role,...(p.highlights??[]),...(p.dataDimensions??[]),...(p.architecture??[]).flatMap(s=>[s.label,s.detail]),p.media?.alt])if(text)check(text,'project '+p.id)}
if(problems.length){console.error(problems.join('\n'));process.exitCode=1}else console.log('i18n verified: '+keys.length+' source messages × '+locales.length+' locale packs; '+notes.length+' notes × '+locales.length+' translations.');
