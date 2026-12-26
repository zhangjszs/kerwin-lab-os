import assert from 'node:assert/strict';
import {test} from 'node:test';
import {effectiveSummary,parseSnapshot} from '../src/core/snapshot';
const allowed=new Set(['owner/repo']);
test('summary freshness follows the 48-hour feed boundary without mutating shared snapshots',()=>{
 const entry={repo:'owner/repo',status:'ok' as const,fetchedAt:'2026-12-01T00:00:00Z',stars:9};
 const boundary=Date.parse(entry.fetchedAt)+48*3600000;
 assert.equal(effectiveSummary(entry,boundary),entry);
 assert.deepEqual(effectiveSummary(entry,boundary+1),{...entry,status:'stale'});
 assert.equal(entry.status,'ok');
 for(const fetchedAt of [undefined,'invalid'])assert.equal(effectiveSummary({...entry,fetchedAt},boundary)?.status,'stale');
 for(const status of ['stale','unavailable'] as const)assert.equal(effectiveSummary({...entry,status},boundary)?.status,status);
 assert.equal(effectiveSummary(undefined,boundary),undefined);
});
test('snapshot parser only accepts registered public fields and safe commit URLs',()=>{
 const sha='a'.repeat(40),repo='owner/repo',date='2026-11-30T00:00:00Z';
 const good={repo,status:'stale',stars:0,release:'v1',fetchedAt:date,commit:{sha,message:'Commit',date,url:'https://github.com/'+repo+'/commit/'+sha}};
 const data=parseSnapshot({generatedAt:date,entries:[{...good,repo:'private/repo'},good,good]},allowed);
 assert.equal(data.entries.length,1);assert.equal(data.entries[0].stars,0);assert.equal(data.entries[0].status,'stale');assert.equal(data.entries[0].commit?.sha,sha);
 const unsafe=parseSnapshot({entries:[{...good,stars:-1,commit:{...good.commit,url:'javascript:alert(1)'}}]},allowed);
 assert.equal(unsafe.entries[0].commit,undefined);assert.equal(unsafe.entries[0].stars,undefined);
});
test('unavailable snapshots do not expose cached metrics',()=>{
 const data=parseSnapshot({entries:[{repo:'owner/repo',status:'unavailable',stars:50,release:'v1'}]},allowed);
 assert.deepEqual(data.entries,[{repo:'owner/repo',status:'unavailable'}]);assert.throws(()=>parseSnapshot({},allowed));
});

test('malformed status values cannot turn unavailable data into a public snapshot',()=>{
 const row={repo:'owner/repo',stars:50,release:'v1'};
 for(const status of [['unavailable'],['ok'],['stale'],{toString:null},null,1]){
  const data=parseSnapshot({entries:[{...row,status}]},allowed);
  assert.deepEqual(data.entries,[]);
 }
 const data=parseSnapshot({entries:[{...row,status:['ok']},{...row,status:'unavailable'}]},allowed);
 assert.deepEqual(data.entries,[{repo:'owner/repo',status:'unavailable'}]);
});

test('explicit offsets normalize to UTC in generated, fetched, commit and feed times',()=>{
 const repo='owner/repo',sha='a'.repeat(40);
 for(const [input,expected] of [
  ['2026-01-01T00:30:00.123456789+08:00','2025-12-31T16:30:00.123456789Z'],
  ['2024-02-29T22:30:00-03:00','2024-03-01T01:30:00Z'],
  ['2026-02-29T00:00:00Z',null],['2026-02-30T00:30:00+08:00',null],
  ['2026-03-04T24:00:00Z',null],['2026-03-04T00:00:00',null],['0',null]
 ] as const){
  const commit={sha,message:'public',date:input,url:'https://github.com/'+repo+'/commit/'+sha};
  const feed={status:'ok',fetchedAt:input,events:[{id:sha,label:'public',date:input}]};
  const row={repo,status:'ok',fetchedAt:input,commit,activity:{commit:feed}};
  const {generatedAt,entries:[entry]}=parseSnapshot({generatedAt:input,entries:[row]},allowed);
  assert.equal(generatedAt,expected);
  assert.equal(entry.fetchedAt,expected??undefined);
  assert.equal(entry.commit?.date,expected??undefined);
  const activity=entry.activity!.commit;
  if(expected===null)assert.equal(activity.status,'unavailable');
  else{
   assert.equal(activity.status,'ok');
   assert.equal(activity.fetchedAt,expected);
   assert.equal(activity.events[0].date,expected);
  }
 }
});

test('release summaries and events agree on displayable tags and keep valid repository data',()=>{
 const repo='owner/repo',date='2026-12-01T00:00:00Z';
 for(const tag of ['','..','bad/../ref','bad//part','has space','a.lock','\ud800','release/稳定版','v1.0.0+build']){
  const release={status:'ok',fetchedAt:date,events:[{id:tag,label:tag,date,prerelease:false}]};
  const [entry]=parseSnapshot({entries:[{repo,status:'ok',stars:3,release:tag,activity:{release}}]},allowed).entries;
  assert.equal(entry.stars,3);
  const valid=['release/稳定版','v1.0.0+build'].includes(tag);
  assert.equal(entry.release,valid?tag:undefined);
  const feed=entry.activity!.release;
  assert.equal(feed.status,valid?'ok':'unavailable');
  if(valid)assert.equal(feed.events[0].url,'https://github.com/owner/repo/releases/tag/'+encodeURIComponent(tag));
 }
});
