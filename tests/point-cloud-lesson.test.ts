import assert from 'node:assert/strict';
import test from 'node:test';
import {baseline,candidate,candidates,center,floodClusters,frame,gridEdges,heightGate,kdEdges,kept,radius,squaredDistance,unionClusters,type Point} from '../src/apps/perception/point-cloud-lesson';

test('the fixed frame preserves return identities through the height gate and candidate centers',()=>{
 assert.ok(frame.length>kept.length);
 assert.deepEqual(heightGate([[0,0,.099],[0,0,.1],[0,0,.6],[0,0,.601]]),[1,2]);
 assert.deepEqual(baseline,candidate);
 assert.deepEqual(candidates[0],[0,1,2]);
 assert.ok(Math.abs(center(candidates[0])[0]-.24)<1e-9);
 assert.ok(squaredDistance(frame[0],frame[2])>radius**2);
 assert.ok(squaredDistance(frame[0],frame[1])<=radius**2);
 assert.ok(squaredDistance(frame[1],frame[2])<=radius**2);
 assert.ok(candidates.flat().every(id=>kept.includes(id)));
});

test('both spatial searches match a brute-force oracle, including negative cells and 3D boundaries',()=>{
 const fixed:Point[]=[[-1,0,0],[0,0,0],[0,0,1],[0,0,1.0002],[0.8,0.8,0],[2,2,2],[2,2,2]];
 const rand=Array.from({length:108},(_,i):Point=>[Math.sin(i*1.71)*4,Math.cos(i*2.87)*4,Math.cos(i*.13)*1.7]);
 for(const points of [[],fixed,rand]){
  for(const r of [.1,.45,1,3]){
   const edges=points.flatMap((p,i)=>points.flatMap((q,j)=>j>i&&squaredDistance(p,q)<=r*r?[[i,j]]:[]));
   assert.deepEqual(kdEdges(points,r).sort(),edges.sort());
   assert.deepEqual(gridEdges(points,r).sort(),edges.sort());
   assert.deepEqual(floodClusters(points.length,kdEdges(points,r)),unionClusters(points.length,gridEdges(points,r)));
  }
 }
 assert.deepEqual(gridEdges(fixed,0),[]);
 assert.deepEqual(kdEdges(fixed,NaN),[]);
});
