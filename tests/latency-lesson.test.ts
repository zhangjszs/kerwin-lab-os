import assert from 'node:assert/strict';
import test from 'node:test';
import {latencyExample,timingFor} from '../src/apps/perception/latency-lesson';

test('same input: a compute win is not necessarily an end-to-end win',()=>{
 const [base,fast]=latencyExample(2);
 assert.deepEqual([base.compute,fast.compute],[14,7]);
 assert.deepEqual([base.wait,fast.wait],[4,11]);
 assert.deepEqual([base.receive,fast.receive],[22,22]);
 assert.deepEqual([base.elapsed,fast.elapsed],[20,20]);
});
test('crossing a tick saves a cycle; exact boundary is defined and accounting closes',()=>{
 assert.equal(timingFor(6,14).publish,20);
 assert.equal(timingFor(7,14).publish,40);
 assert.deepEqual(latencyExample(10).map(row=>row.elapsed),[32,12]);
 for(let phase=0;phase<20;phase++){
  for(const row of latencyExample(phase)){
   assert.equal(row.compute+row.wait+2,row.elapsed);
   assert.ok(row.wait>=0&&row.wait<20);
   assert.equal(row.publish%20,0);
  }
 }
});
