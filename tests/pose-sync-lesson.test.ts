import assert from 'node:assert/strict';
import test from 'node:test';
import {classifyPose,lidarArrival,lidarStamp,poseSamples,selectPose,withCArrival} from '../src/apps/perception/pose-sync-lesson';
test('waiting admits a newer pose, not a future sensor timestamp',()=>{
 assert.equal(selectPose(poseSamples,lidarArrival,20)?.id,'A');
 assert.equal(selectPose(poseSamples,17,20)?.id,'A');
 assert.equal(selectPose(poseSamples,18,20)?.id,'B');
 assert.equal(selectPose(poseSamples,25,20)?.id,'B');
 assert.equal(selectPose(poseSamples,28,20)?.id,'C');
 assert.equal(classifyPose(poseSamples[3],99,25),'future');
 assert.equal(selectPose([...poseSamples].reverse(),25,20)?.id,'B');
});
test('age and deadlines both fail closed; no extrapolation or stale substitution',()=>{
 assert.equal(selectPose(poseSamples,10,5),null);
 assert.equal(selectPose(poseSamples,25,3),null);
 assert.equal(selectPose(poseSamples,25,4)?.id,'B');
 assert.equal(selectPose(poseSamples,28,0),null);
 assert.equal(selectPose([],99,100),null);
});
test('the F001 fixture accepts C at the exact receive deadline and matches an equal-age B',()=>{
 assert.equal(lidarStamp,0);
 assert.equal(lidarArrival,10);
 assert.equal(selectPose(withCArrival(21),20,10)?.id,'B');
 assert.equal(selectPose(withCArrival(20),20,10)?.id,'C');
 assert.equal(selectPose(withCArrival(20),20,1)?.id,'C');
 assert.equal(selectPose(withCArrival(21),20,4)?.id,'B');
 assert.equal(selectPose(withCArrival(21),20,3),null);
 assert.equal(poseSamples[2].arrival,28);
});
