import assert from 'node:assert/strict';
import test from 'node:test';
import {guardedHandoff,handoffAt} from '../src/apps/perception/route-handoff-lesson';

test('a valid result authorizes exactly the checked version with live eligibility',()=>{
 assert.equal(guardedHandoff('V17',{version:'V17',passed:true},true),'pass');
 assert.equal(guardedHandoff('V18',{version:'V17',passed:true},true),'mismatch');
 assert.equal(guardedHandoff('V17',{version:'V17',passed:true},false),'revoked');
 assert.equal(guardedHandoff('V17',{version:'V17',passed:false},true),'failed');
 assert.equal(guardedHandoff('V17',null,true),'unvalidated');
});
test('replacement and revocation occur before validation returns and cannot use V17 approval',()=>{
 assert.equal(handoffAt('replace',1).route,'V17');
 assert.equal(handoffAt('replace',2).route,'V18');
 assert.equal(handoffAt('replace',2).proof,null);
 assert.deepEqual(handoffAt('replace',3).proof,{version:'V17',passed:true});
 assert.equal(handoffAt('replace',3).guarded,'pending');
 for(const [scenario,expected] of [['replace','mismatch'],['stable','pass'],['revoke','revoked']] as const){
  assert.equal(handoffAt(scenario,4).booleanOnly,'pass');
  assert.equal(handoffAt(scenario,4).guarded,expected);
 }
});
