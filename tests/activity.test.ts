import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sanitizeActivity,sanitizeFeed,effectiveFeed} from '../src/core/activity.mjs';
import {collectActivity} from '../scripts/github-activity.mjs';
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
 const event=activity.deployment.events[0];assert.equal(event.url,'https://api.github.com/repos/owner/repo/deployments/12/statuses/23');assert.equal('environment_url' in event,false);
});
test('timeline uses allowlisted projects and excludes unavailable evidence',()=>{
 const project=projects[0],a={ci:{status:'ok',fetchedAt:date,events:[run]}};
 const data=parseSnapshot({generatedAt:date,entries:[{repo:project.repo,status:'ok',activity:a},{repo:projects[1].repo,status:'unavailable',activity:a}]},new Set(projects.map(p=>p.repo)));
 const items=projectActivity(projects,data,Date.parse(date));
 assert.equal(engineeringEvents(items,{kind:'ci'}).length,1);
 assert.equal(engineeringEvents(items,{kind:'deployment'}).length,0);
 assert.equal(engineeringEvents(items,{project:project.id,since:Date.parse(date)+1}).length,0);
});
