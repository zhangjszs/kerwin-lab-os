import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseSnapshot} from '../src/core/snapshot';
const allowed=new Set(['owner/repo']);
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
