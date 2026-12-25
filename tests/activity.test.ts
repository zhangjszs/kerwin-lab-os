import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sanitizeActivity,sanitizeFeed,effectiveFeed} from '../src/core/activity.mjs';
import {collectActivity} from '../scripts/github-activity.mjs';
import {githubHttpError} from '../scripts/github-http.mjs';
import {parseSnapshot} from '../src/core/snapshot';
import {projectActivity,engineeringEvents} from '../src/core/engineering';
import {projects} from '../src/registry/apps';
const repo='owner/repo',date='2026-12-01T00:00:00Z',sha='a'.repeat(40);
const run={id:'42',date,label:'CI',sha,state:'completed',conclusion:'success',url:'javascript:alert(1)',token:'private'};
test('activity feed strips private payload and builds exact source URLs; CI cannot become deployment',()=>{
 const a=sanitizeActivity(repo,{ci:{status:'ok',fetchedAt:date,events:[run,run]},deployment:{status:'ok',fetchedAt:date,events:[run]}});
 assert.equal(a.ci.events.length,1);assert.equal(a.ci.events[0].url,'https://github.com/owner/repo/actions/runs/42');assert.equal('token' in a.ci.events[0],false);
 assert.equal(a.deployment.status,'unavailable');
 assert.equal(sanitizeFeed(repo,'ci',{status:'ok',fetchedAt:date,events:[{...run,state:'queued'}]}).status,'unavailable');
 assert.equal(effectiveFeed(a.ci,Date.parse(date)+49*3600000).status,'stale');
});
test('collector distinguishes empty, denied, stale and successful deployment evidence',async()=>{
 const previous={ci:{status:'ok',fetchedAt:date,events:[run]}};
 const info={created_at:date,default_branch:'main'};
 const activity=await collectActivity(repo,info,previous,async(path:string)=>{
  if(path.includes('/commits?'))return [];
  if(path.includes('/releases?'))throw Error('GitHub HTTP 403');
  if(path.includes('/actions/'))throw Error('GitHub HTTP 503');
  if(path.includes('/statuses?'))return [{id:23,created_at:date,state:'success',environment_url:'https://secret.example'}];
  if(path.includes('/deployments?'))return [{id:12,sha,payload:{secret:'omit'}}];
  throw Error('unexpected request');
 });
 assert.equal(activity.commit.status,'ok');assert.deepEqual(activity.commit.events,[]);
 assert.equal(activity.release.status,'unavailable');assert.equal(activity.ci.status,'stale');
 const event=activity.deployment.events[0];assert.equal(event.url,'https://github.com/owner/repo/deployments');assert.equal('environment_url' in event,false);
});
test('timeline uses allowlisted projects and excludes unavailable evidence',()=>{
 const project=projects[0],a={ci:{status:'ok',fetchedAt:date,events:[run]}};
 const data=parseSnapshot({generatedAt:date,entries:[{repo:project.repo,status:'ok',activity:a},{repo:projects[1].repo,status:'unavailable',activity:a}]},new Set(projects.map(p=>p.repo)));
 const items=projectActivity(projects,data,Date.parse(date));
 assert.equal(engineeringEvents(items,{kind:'ci'}).length,1);
 assert.equal(engineeringEvents(items,{kind:'deployment'}).length,0);
 assert.equal(engineeringEvents(items,{project:project.id,since:Date.parse(date)+1}).length,0);
});

const info={created_at:date,default_branch:'main'};
const previousCI={ci:{status:'ok',fetchedAt:date,events:[run]}};
const previousDeployment={deployment:{status:'ok',fetchedAt:date,events:[{id:'12/23',date,sha,state:'success',url:'https://api.github.com/repos/owner/repo/deployments/12/statuses/23'}]}};
async function withCIFailure(error:unknown,previous:unknown=previousCI){
 return collectActivity(repo,info,previous,async(path:string)=>{
  if(path.includes('/actions/'))throw error;
  return [];
 });
}
test('403 throttling headers or messages and 429 retain sanitized stale cache, permission denials clear it',async()=>{
 for(const response of [
  new Response('Forbidden',{status:403,headers:{'x-ratelimit-remaining':'0'}}),
  new Response(JSON.stringify({message:'API rate limit exceeded'}),{status:403}),
  new Response(JSON.stringify({message:'You have exceeded a secondary rate limit.'}),{status:403,headers:{'x-ratelimit-remaining':'17'}}),
  new Response('Too many requests',{status:429}),
 ]){
  const error=await githubHttpError(response);
  const result=await withCIFailure(error);
  assert.equal(result.ci.status,'stale');assert.equal(result.ci.fetchedAt,date);assert.equal(result.ci.events.length,1);
  assert.equal('token' in result.ci.events[0],false);
  assert.equal((await withCIFailure(error,{})).ci.status,'unavailable');
 }
 for(const status of [401,403,404,451]){
  const error=await githubHttpError(new Response(JSON.stringify({message:'Resource not accessible',documentation_url:'https://docs.github.com/rate-limits'}),{status,headers:{'x-ratelimit-remaining':'10'}}));
  const result=await withCIFailure(error);
  assert.deepEqual(result.ci,{status:'unavailable',events:[]});
 }
 assert.equal((await withCIFailure(new TypeError('fetch failed'))).ci.status,'stale');
});
test('deployment status collection retains partial success and never reuses denied subrequest evidence',async()=>{
 const collect=(failure:unknown,allFail=false,empty=false)=>collectActivity(repo,info,previousDeployment,async(path:string)=>{
  if(path.includes('/deployments?'))return [{id:12,sha},{id:13,sha},{id:14,sha}];
  if(path.includes('/deployments/13/')||allFail&&path.includes('/statuses?'))throw failure;
  if(path.includes('/statuses?'))return empty?[]:[{id:path.includes('/12/')?24:25,created_at:date,state:'success',environment_url:'https://secret.example'}];
  return [];
 });
 const denied=await githubHttpError(new Response('Forbidden',{status:403}));
 const partial=await collect(denied);
 assert.equal(partial.deployment.status,'ok');assert.equal(partial.deployment.partial,true);
 assert.deepEqual(partial.deployment.events.map((e:{id:string})=>e.id).sort(),['12/24','14/25']);
 for(const e of partial.deployment.events){assert.equal(e.url,'https://github.com/owner/repo/deployments');assert.equal('environment_url' in e,false)}
 const emptyPartial=await collect(denied,false,true);
 assert.equal(emptyPartial.deployment.partial,true);assert.deepEqual(emptyPartial.deployment.events,[]);
 const cached=await collect(new Error('network'),true);
 assert.equal(cached.deployment.status,'stale');assert.equal(cached.deployment.events[0].url,'https://github.com/owner/repo/deployments');
 assert.deepEqual((await collect(denied,true)).deployment,{status:'unavailable',events:[]});
});
test('top-level deployment failure and mixed all-failed statuses fail closed when visibility is denied',async()=>{
 const denied=await githubHttpError(new Response('Forbidden',{status:403}));
 const throttle=await githubHttpError(new Response('Too many requests',{status:429}));
 const top=(error:unknown)=>collectActivity(repo,info,previousDeployment,async(path:string)=>{if(path.includes('/deployments?'))throw error;return []});
 assert.equal((await top(throttle)).deployment.status,'stale');
 assert.equal((await top(denied)).deployment.status,'unavailable');
 const mixed=await collectActivity(repo,info,previousDeployment,async(path:string)=>{
  if(path.includes('/deployments?'))return [{id:12,sha},{id:13,sha}];
  if(path.includes('/deployments/12/'))throw throttle;
  if(path.includes('/deployments/13/'))throw denied;
  return [];
 });
 assert.deepEqual(mixed.deployment,{status:'unavailable',events:[]});
 const parsed=sanitizeFeed(repo,'deployment',{status:'ok',fetchedAt:date,events:previousDeployment.deployment.events,partial:true});
 assert.equal(parsed.status,'ok');if(parsed.status==='ok')assert.equal(parsed.partial,true);
 assert.equal('partial' in sanitizeFeed(repo,'ci',{...previousCI.ci,partial:true}),false);
});

test('CI and deployment evidence require string commit identities',()=>{
 for(const invalidSha of [[sha],{toString:null},null,42]){
  const ci=sanitizeFeed(repo,'ci',{status:'ok',fetchedAt:date,events:[{...run,sha:invalidSha}]});
  assert.deepEqual(ci,{status:'unavailable',events:[]});
  const deployment=sanitizeFeed(repo,'deployment',{status:'ok',fetchedAt:date,events:[{id:'12/23',date,sha:invalidSha,state:'success'}]});
  assert.deepEqual(deployment,{status:'unavailable',events:[]});
 }
});
