import assert from 'node:assert/strict';
import test from 'node:test';
import {classifyPose,lidarArrival,poseSamples,selectPose} from '../src/apps/perception/pose-sync-lesson';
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
