import assert from 'node:assert/strict';
import test from 'node:test';
import {createFsacCourse,type CourseId} from '../src/apps/perception/fsac-track';
import {createFsacModel} from '../src/apps/perception/fsac-model';

for(const id of ['autocross','skidpad','acceleration'] satisfies CourseId[]){
 test(`procedural ${id}: unique cones, observed-only map and reproducible reset`,()=>{
  const course=createFsacCourse(id);
  assert.deepEqual(createFsacCourse(id).cones,course.cones);
  assert.equal(new Set(course.cones.map(cone=>cone.id)).size,course.cones.length);
  assert.equal(course.cones.filter(cone=>cone.side==='start').length,4);
  const model=createFsacModel(course), observed=new Set<number>();
  const start=model.observe(course.poseAt(0));
  for(let i=0;i<36;i++){
   const pose=course.poseAt(i*course.length/36),frame=model.observe(pose);
   for(const cone of frame.visible){
    assert.ok(Math.hypot(cone.x-pose.x,cone.z-pose.z)<=frame.range);
    observed.add(cone.id);
   }
   assert.deepEqual(new Set(frame.known.map(cone=>cone.id)),observed);
   for(const pair of frame.pairs){
    assert.equal(pair.left.side,'left');assert.equal(pair.right.side,'right');
    assert.ok(observed.has(pair.left.id)&&observed.has(pair.right.id));
   }
  }
  assert.ok(observed.size>0);
  model.reset();
  assert.deepEqual(model.observe(course.poseAt(0)),start);
 });
}
