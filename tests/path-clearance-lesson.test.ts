import assert from 'node:assert/strict';
import test from 'node:test';
import {checks,closestOnSegment,coneCenters,defaultClearanceThreshold,nearestPoint,previewClearance,shiftTeachingCone} from '../src/apps/perception/path-clearance-lesson';

test('nearest clearance checks the segment interior, clamped endpoints and zero length',()=>{
 assert.deepEqual(nearestPoint([1,1],[0,0],[2,0]),{foot:[1,0],distance:1});
 assert.deepEqual(nearestPoint([3,0],[0,0],[2,0]),{foot:[2,0],distance:1});
 assert.deepEqual(nearestPoint([0,1],[0,0],[0,0]),{foot:[0,0],distance:1});
 assert.equal(closestOnSegment([], [0,0],[2,0]),null);
});
test('both F001 teaching routes use the same cone centres and differ at the default threshold',()=>{
 assert.equal(coneCenters.length,7);
 const original=Math.min(...checks[0].map(row=>row.distance));
 const alternate=Math.min(...checks[1].map(row=>row.distance));
 assert.ok(Math.abs(original-.24)<1e-9);
 assert.ok(original<.55 && alternate>.55 && alternate<1);
 assert.equal(checks[0].find(row=>row.distance===original)?.cone,0);
});
test('the synthetic obstacle changes geometry but not the original centers; unrounded threshold equality passes',()=>{
 const normal=previewClearance(coneCenters,defaultClearanceThreshold);
 assert.deepEqual(normal.passes,[false,true]);
 const alternateMinimum=normal.minima[1];
 assert.deepEqual(previewClearance(coneCenters,alternateMinimum).passes,[false,true]);
 assert.deepEqual(previewClearance(coneCenters,alternateMinimum+1e-8).passes,[false,false]);
 assert.deepEqual(previewClearance([],defaultClearanceThreshold).passes,[false,false]);
 assert.deepEqual(previewClearance([],defaultClearanceThreshold).nearest,[null,null]);
 const moved=shiftTeachingCone(coneCenters,[-.8,0]);
 assert.notDeepEqual(moved[0],coneCenters[0]);
 assert.deepEqual(moved.slice(1),coneCenters.slice(1));
 assert.deepEqual(previewClearance(moved,defaultClearanceThreshold).passes,[true,false]);
 assert.deepEqual(previewClearance(coneCenters,defaultClearanceThreshold).passes,[false,true]);
});
