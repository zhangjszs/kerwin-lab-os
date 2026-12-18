import assert from 'node:assert/strict';
import {test} from 'node:test';
import {firstTransport,transportAt,transportFaultOptions,transportOffsets,type TransportFault} from '../src/apps/perception/pipeline-transport';

const state=(fault:TransportFault,position=1)=>transportAt(position,{canPublish:true,phase:10,fault});

test('first arrival and the first packet marker agree before, at and after the 0.8 boundary',()=>{
 const approach=state('none',firstTransport.receive-.00001);
 assert.equal(approach.packet,'first');
 assert.ok(approach.packetProgress<1);
 assert.equal(approach.receipts,0);
 assert.equal(state('none',firstTransport.publish).packetProgress,0);
 for(const mark of [firstTransport.receive,firstTransport.receive+.00001]){
  const arrival=state('none',mark);
  assert.equal(arrival.packetProgress,1);
  assert.equal(arrival.receipts,1);
  assert.equal(arrival.consumed,0);
 }
 assert.equal(state('none',firstTransport.consume).consumed,1);
});

test('timing separates waiting for the next scheduler tick from communication delay',()=>{
 const timing=(phase:number,delay?:number)=>transportAt(1,{canPublish:true,phase,delay}).timing;
 assert.deepEqual(timing(10),{arrival:10,compute:7,ready:17,wait:3,publish:20,receive:22,delay:2,elapsed:12});
 assert.deepEqual([timing(13).publish,timing(14).publish],[20,40]);
 assert.equal(timing(13,20).publish,timing(13).publish);
 assert.equal(timing(13,20).receive,40);
 assert.equal(timing(13,0).receive,20);
 assert.equal(timing(13,Infinity).delay,2);
});

test('acknowledgement is separate from enqueue, send, receipt and effective consumption',()=>{
 const kinds=state('none').events.map(e=>e.kind);
 assert.deepEqual(kinds,['ready','queued','published','received','consumed','acknowledged']);
 assert.deepEqual([state('none').enqueued,state('none').attempts,state('none').receipts,state('none').consumed],[1,1,1,1]);
 assert.equal(state('none',firstTransport.queued).attempts,0);
 assert.equal(state('none',firstTransport.consume).acknowledged,false);
});

test('retry uses an unchanged F001 identity; preserving and losing the record have different outcomes',()=>{
 for(const fault of ['restart','exit-after-consume'] as const){
  const done=state(fault);
  assert.deepEqual([done.attempts,done.receipts,done.consumed,done.duplicate,done.acknowledged],[2,2,1,true,true]);
  assert.equal(done.events.at(-1)?.kind,'acknowledged');
  const retry=done.events.find(e=>e.kind==='retried')!;
  assert.deepEqual([state(fault,retry.at).packet,state(fault,retry.at).packetProgress],['retry',0]);
 }
 const restart=state('restart');
 assert.deepEqual(restart.events.slice(5).map(e=>e.kind),['lost','senderRestarted','timeout','retried','retryArrived','duplicate','acknowledged']);
 const recordLoss=state('lost-record');
 assert.deepEqual([recordLoss.attempts,recordLoss.receipts,recordLoss.consumed,recordLoss.duplicate],[2,2,2,false]);
 assert.ok(recordLoss.events.find(e=>e.kind==='recordLost')!.at<recordLoss.events.find(e=>e.kind==='consumedAgain')!.at);
});

test('exit after receive but before consume differs from exit after consuming',()=>{
 const before=state('exit-before-consume');
 const exit=before.events.find(e=>e.kind==='exitBefore')!;
 assert.deepEqual([state('exit-before-consume',exit.at).receipts,state('exit-before-consume',exit.at).consumed],[1,0]);
 assert.deepEqual([before.attempts,before.receipts,before.consumed,before.duplicate],[2,2,1,false]);
 const after=state('exit-after-consume').events.find(e=>e.kind==='exitAfter')!;
 assert.equal(state('exit-after-consume',after.at).consumed,1);
});

test('old generation is rejected; rollback distinguishes independent evidence from unknown',()=>{
 const old=state('old-generation');
 assert.deepEqual([old.attempts,old.receipts,old.consumed,old.acknowledged],[1,1,0,false]);
 assert.equal(old.latest?.kind,'oldRejected');
 const verified=state('rollback-verified'),unknown=state('rollback-unknown');
 assert.equal(verified.latest?.kind,'rollbackBlocked');
 assert.equal(verified.knowledge,'known');
 assert.equal(unknown.latest?.kind,'rollbackUnknown');
 assert.equal(unknown.knowledge,'unknown');
 assert.equal(unknown.attempts,1);
 assert.equal(verified.attempts,1);
});

test('blocked guard and arbitrary replay positions never publish; reconstructions are deterministic',()=>{
 for(const [fault] of transportFaultOptions){
  const offsets=transportOffsets(fault);
  assert.ok(offsets.every((at,i)=>!i||at>offsets[i-1]));
  assert.deepEqual(state(fault),state(fault));
  for(const pos of [0,...offsets,1]){
   const blocked=transportAt(pos,{canPublish:false,phase:19,fault});
   assert.deepEqual([blocked.enqueued,blocked.attempts,blocked.receipts,blocked.consumed],[0,0,0,0]);
   assert.deepEqual(blocked.events,[]);
   assert.equal(blocked.packet,'blocked');
  }
 }
});
