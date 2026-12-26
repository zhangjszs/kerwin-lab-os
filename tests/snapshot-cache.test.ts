import test from 'node:test';
import assert from 'node:assert/strict';
import {cachedEntry,collectSnapshotEntry} from '../scripts/snapshot-cache.mjs';
import {githubHttpError} from '../scripts/github-http.mjs';
const repo='owner/public-repo';
const row={repo,status:'ok',stars:10,release:'v1',privateField:'must not publish',commit:{sha:'a'.repeat(40),message:'public',date:'2026-11-30T00:00:00Z',url:'https://github.com/'+repo+'/commit/'+'a'.repeat(40),secretField:'omit'}};
test('snapshot cache fails closed if visibility is unconfirmed or denied',()=>{
 assert.equal(cachedEntry(repo,row,false),null);
 for(const code of [401,403,404,451])assert.equal(cachedEntry(repo,row,true,'GitHub HTTP '+code),null);
 assert.equal(cachedEntry(repo,{...row,repo:'other/private'},true),null);
});
test('confirmed public snapshot cache retains only allowlisted fields',()=>{
 const old=cachedEntry(repo,row,true,'temporary network failure');
 assert.equal(old?.status,'stale');assert.equal(old?.stars,10);
 assert.equal('privateField' in old!,false);assert.equal('secretField' in old!.commit!,false);
 assert.equal(cachedEntry(repo,{...row,commit:{...row.commit,url:'javascript:alert(1)'}},true)?.commit,undefined);
});

const info={private:false,visibility:'public',stargazers_count:15,created_at:row.commit.date,default_branch:'main'};
const publicFeed=async(path:string)=>path.includes('/actions/')?{workflow_runs:[]}:[];
test('cache fallback cannot race a later access denial from a sibling request',async()=>{
 const transient=await githubHttpError(new Response('',{status:503}));
 const throttle=await githubHttpError(new Response('',{status:429}));
 for(const code of [401,403,404,451]){
  const denied=await githubHttpError(new Response('',{status:code}));
  for(const denialFirst of [true,false]){
   const request=async(path:string)=>{
    if(path.includes('/commits?'))throw denialFirst?denied:transient;
    await Promise.resolve();
    throw denialFirst?transient:denied;
   };
   const entry=await collectSnapshotEntry(repo,info,row,request,publicFeed);
   assert.deepEqual(entry,{repo,status:'unavailable'});
  }
 }
 const retry=async(path:string)=>{throw path.includes('/commits?')?throttle:transient};
 assert.equal((await collectSnapshotEntry(repo,info,row,retry,publicFeed)).status,'stale');
});
test('a summary outage cannot revive a denied CI feed or discard fresh public observations',async()=>{
 const date=row.commit.date;
 const ci={status:'ok',fetchedAt:date,events:[{id:'42',date,label:'CI',sha:row.commit.sha,state:'completed',conclusion:'success'}]};
 const old={...row,activity:{ci}};
 const summary=async()=>{throw Error('GitHub HTTP 503')};
 const feeds=async(path:string)=>{
  if(path.includes('/actions/'))throw Error('GitHub HTTP 403');
  return [];
 };
 const entry=await collectSnapshotEntry(repo,info,old,summary,feeds);
 assert.equal(entry.status,'stale');
 assert.deepEqual(entry.activity.ci,{status:'unavailable',events:[]});
 assert.equal(entry.activity.commit.status,'ok');
 assert.equal(entry.activity.creation.events[0].date,date);
});
test('only confirmed public repositories load data and an absent release is a valid result',async()=>{
 let calls=0;
 const request=async(_path:string,allow404:boolean)=>{calls++;return allow404?null:[]};
 for(const visibility of [null,{private:true,visibility:'public'},{visibility:'public'},{...info,visibility:'private'}]){
  assert.deepEqual(await collectSnapshotEntry(repo,visibility,row,request,request),{repo,status:'unavailable'});
 }
 assert.equal(calls,0);
 const current=await collectSnapshotEntry(repo,info,row,request,publicFeed);
 assert.equal(current.status,'ok');
 assert.equal(current.stars,15);
 assert.equal(current.release,null);
 assert.equal(current.commit,null);
});

test('rate-limited summary cache still requires current public visibility',async()=>{
 const error=await githubHttpError(new Response('Forbidden',{status:403,headers:{'x-ratelimit-remaining':'0'}}));
 assert.equal(cachedEntry(repo,row,false,error),null);
 assert.equal(cachedEntry(repo,row,true,error)?.status,'stale');
 assert.equal(cachedEntry(repo,row,true,await githubHttpError(new Response('Forbidden',{status:403}))),null);
});

test('cached summaries retain the UTC observation day and discard invalid calendar dates',()=>{
 const fetchedAt='2026-12-02T01:15:00+08:00';
 const entry=cachedEntry(repo,{...row,fetchedAt,commit:{...row.commit,date:'2026-02-29T12:00:00Z'}},true);
 assert.equal(entry?.fetchedAt,'2026-12-01T17:15:00Z');
 assert.equal(entry?.commit,undefined);
});

test('invalid release tags are omitted from live and cached summaries without claiming no release',async()=>{
 for(const tag of ['..','bad//part','\ud800','release/稳定版']){
  const request=async(_path:string,allow404:boolean)=>allow404?{tag_name:tag}:[];
  const fresh=await collectSnapshotEntry(repo,info,row,request,publicFeed);
  const cached=cachedEntry(repo,{...row,release:tag},true);
  const expected=tag==='release/稳定版'?tag:undefined;
  assert.equal(fresh.release,expected);
  assert.equal(cached?.release,expected);
 }
});
