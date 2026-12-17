import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pipelineAt,pipelineAnchors,pipelineStages} from '../src/apps/perception/pipeline-lesson';

test('the teaching frame remains F001 across all eight deterministic stages',()=>{
 const stages=pipelineAnchors.map(position=>pipelineAt(position,'stable'));
 assert.deepEqual(stages.map(s=>s.stage),pipelineStages);
 assert.ok(stages.every(s=>s.frameId==='F001'));
 assert.equal(stages[3].pose?.id,'B');
 assert.ok(stages[4].minima[0]<stages[4].threshold);
 assert.ok(stages[4].minima[1]>stages[4].threshold);
 assert.equal(stages[5].handoff.guarded,'pass');
 assert.equal(stages[6].accepted,0);
 assert.equal(pipelineAt((6+.75)/8,'stable').accepted,0);
 assert.equal(pipelineAt((6+.9)/8,'stable').accepted,1);
 assert.equal(stages[7].accepted,1);
 assert.deepEqual([stages[6].timing.publish,stages[6].timing.receive],[20,22]);
});

test('stale validation or revocation never yields a receipt, and retry does not duplicate it',()=>{
 for(const [mode,reason] of [['replace','mismatch'],['revoke','revoked']] as const){
  const blocked=pipelineAt(1,mode);
  assert.equal(blocked.handoff.guarded,reason);
  assert.equal(blocked.canPublish,false);
  assert.equal(blocked.accepted,0);
  assert.equal(blocked.duplicate,false);
 }
 const retry=pipelineAt(1,'restart');
 assert.equal(retry.accepted,1);
 assert.equal(retry.duplicate,true);
 assert.equal(pipelineAt(-1,'stable').stage,'scan');
 assert.equal(pipelineAt(Infinity,'stable').stage,'scan');
});
