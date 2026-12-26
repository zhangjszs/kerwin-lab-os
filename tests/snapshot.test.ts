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
