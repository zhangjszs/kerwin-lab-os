import test from 'node:test';
import assert from 'node:assert/strict';
import {cachedEntry} from '../scripts/snapshot-cache.mjs';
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
