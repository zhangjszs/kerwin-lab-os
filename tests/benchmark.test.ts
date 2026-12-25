import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {parseBenchmark,compareBenchmarks,parseTrackCSV} from '../src/core/benchmark';
import {rosEvidence} from '../src/registry/benchmark-evidence';
import {labRegistry,virtualFiles} from '../src/registry/lab';
const load=(name:string)=>JSON.parse(readFileSync(new URL('../src/data/ros2/'+name,import.meta.url),'utf8'));
const raw=load('trackdrive-baseline.json'),other=load('trackdrive-profiler.json');
test('archived simulator metrics preserve exact source values and signed deltas',()=>{
 const a=parseBenchmark(raw),b=parseBenchmark(other),comparison=compareBenchmarks(a,b);
 assert.equal(a.metrics.best_valid_lap_time_s,15.02);assert.equal(b.metrics.best_valid_lap_time_s,19.16);
 assert.equal(a.metrics.rmse_lateral_m,.351598);assert.equal(b.metrics.rmse_lateral_m,.276121);
 assert.equal(a.metrics.collision_events,15);assert.equal(b.metrics.collision_events,8);
 assert.equal(a.metrics.out_of_bounds_events,1);assert.equal(b.metrics.out_of_bounds_events,0);
 assert.ok(Math.abs(comparison[0].delta-4.14)<1e-10);
 assert.throws(()=>compareBenchmarks(a,{...b,controller:'different'}));
 for(const row of [{...raw,track_version:'other'},{...raw,run_status:'failed'},{...raw,rmse_lateral_m:NaN},{...raw,collision_events:-1},{...raw,collision_events:1.5},{...raw,total_samples:0}])assert.throws(()=>parseBenchmark(row));
});
test('published geometry is validated; not represented as a lidar scan',()=>{
 const track=readFileSync(new URL('../src/data/ros2/trackdrive-loop.csv',import.meta.url),'utf8');
 const cones=parseTrackCSV(track);assert.equal(cones.length,250);assert.deepEqual(cones[0],{x:-.334,y:21.462,type:0});
 for(const invalid of ['0,0,8','0,NaN,0','0,,1','0,0,1,2',''])assert.throws(()=>parseTrackCSV(invalid));
 assert.match(rosEvidence.revision,/^[a-f0-9]{40}$/);
 assert.ok(labRegistry.nodes.find(n=>n.id==='resource:trackdrive-benchmarks')?.sources.includes(rosEvidence.baseline));
 assert.ok([...virtualFiles.values()].some(entry=>entry.node?.id==='resource:trackdrive-benchmarks'));
 assert.match(readFileSync(new URL('../public/licenses/ros2-bsd-3-clause.txt',import.meta.url),'utf8'),/Copyright \(c\) 2026, HUAT FSAC Team/);
});

test('archived benchmark requires exact nonnegative integer event and lap counts',()=>{
 for(const invalid of [NaN,Infinity,-Infinity,1.5,Number.MAX_SAFE_INTEGER+1,0,-1,'1']){
  assert.throws(()=>parseBenchmark({...raw,valid_laps:invalid}));
 }
 for(const key of ['collision_events','out_of_bounds_events'] as const){
  assert.throws(()=>parseBenchmark({...raw,[key]:Number.MAX_SAFE_INTEGER+1}));
 }
 assert.deepEqual(parseBenchmark(raw).metrics,parseBenchmark({...raw,valid_laps:1}).metrics);
});
