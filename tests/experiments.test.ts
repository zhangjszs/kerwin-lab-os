import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planGrid,gridScenarios,simulatePID,defaultPID,PID_STEPS,PID_DT} from '../src/core/experiments';
import {labRegistry,virtualFiles,readContentId} from '../src/registry/lab';
import {encodePIDPreset,readPIDPreset,pidResultCSV} from '../src/core/pid-share';
import {experiments} from '../src/registry/experiments';
import {labNeighbors} from '../src/core/lab';
test('A* and uniform-cost search agree on optimal path and detect unreachable goals',()=>{
 for(const s of Object.values(gridScenarios)){
  const a=planGrid(s),d=planGrid(s,false);
  assert.equal(a.cost,d.cost);
  if(a.cost===null){assert.equal(a.path.length,0);continue}
  assert.deepEqual(a.path[0],s.start);assert.deepEqual(a.path.at(-1),s.goal);
  assert.equal(a.cost,a.path.length-1);
  for(let i=0;i<a.path.length;i++){
   assert.ok(!s.blocked.some(p=>p.x===a.path[i].x&&p.y===a.path[i].y));
   if(i)assert.equal(Math.abs(a.path[i].x-a.path[i-1].x)+Math.abs(a.path[i].y-a.path[i-1].y),1);
  }
  assert.ok(a.visited.length<=d.visited.length);
 }
 assert.equal(planGrid(gridScenarios.open).cost,9);
 assert.equal(planGrid(gridScenarios.corridor).cost,13);
 assert.equal(planGrid(gridScenarios.blocked).cost,null);
 assert.throws(()=>planGrid({...gridScenarios.open,width:100}));
});
test('PID simulation is deterministic, finite, saturated and agrees with zero/proportional analytical limits',()=>{
 const r=simulatePID(defaultPID);
 assert.deepEqual(r,simulatePID(defaultPID));assert.equal(r.samples.length,PID_STEPS+1);
 assert.equal(r.samples.at(-1)?.t,PID_STEPS*PID_DT);
 assert.ok(r.samples.every(s=>[s.y,s.u,s.error].every(Number.isFinite)&&Math.abs(s.u)<=4));
 assert.ok(Math.abs(r.finalError)<.03);
 const zero=simulatePID({kp:0,ki:0,kd:0,target:1});assert.equal(zero.mae,1);assert.equal(zero.finalError,1);
 const proportional=simulatePID({kp:1,ki:0,kd:0,target:1});assert.ok(Math.abs(proportional.samples.at(-1)!.y-.5)<1e-5);
 for(const kp of [0,8])for(const ki of [0,4])for(const kd of [0,1])assert.ok(simulatePID({kp,ki,kd,target:2}).samples.every(s=>Number.isFinite(s.y)&&Math.abs(s.y)<=4.00001));
 assert.throws(()=>simulatePID({...defaultPID,kp:NaN}));
});
test('registered experiments are actual navigable public evidence nodes',()=>{
 for(const experiment of experiments){
  assert.ok(labRegistry.nodes.some(n=>n.id==='experiment:'+experiment.id&&n.target?.app==='playground'));
  assert.ok(labNeighbors(labRegistry,'experiment:'+experiment.id).some(n=>n.id==='project:ros2'));
  assert.ok(virtualFiles.has('/experiments/'+experiment.id+'.md'));
  assert.equal(readContentId('playground',new URLSearchParams('experiment='+experiment.id)),experiment.id);
 }
 assert.equal(readContentId('playground',new URLSearchParams('experiment=../../bad')),null);
});

test('A* prefers deeper nodes on equal f and deterministically avoids the open-grid plateau',()=>{
 const scenario={width:12,height:9,start:{x:1,y:1},goal:{x:10,y:7},blocked:[]};
 const a=planGrid(scenario),d=planGrid(scenario,false);
 assert.equal(a.cost,15);assert.equal(d.cost,15);
 assert.equal(a.visited.length,16);
 assert.equal(a.visited.length,a.path.length);
 assert.ok(a.visited.length<d.visited.length);
 assert.deepEqual(a.path[1],{x:2,y:1});
 assert.deepEqual(a,planGrid(scenario));
 assert.deepEqual(d,planGrid(scenario,false));
 // Equal g (and f) in uniform-cost search still uses y then x.
 assert.deepEqual(d.visited.slice(0,5),[{x:1,y:1},{x:1,y:0},{x:0,y:1},{x:2,y:1},{x:1,y:2}]);
});

test('versioned PID links round-trip slider values and reject ambiguous or invalid inputs',()=>{
 const params={kp:3.1,ki:0,kd:.35,target:1.9};
 const query=(encoded:string)=>new URLSearchParams('open=playground&experiment=pid&pid='+encoded);
 assert.deepEqual(readPIDPreset(query(encodePIDPreset(params))),params);
 assert.deepEqual(readPIDPreset(query('v1.800.400.100.10')),{kp:8,ki:4,kd:1,target:.1});
 for(const value of ['v2.310.0.35.190','v1.311.0.35.190','v1.310.0.35.0','v1.310.0.35.201','v1.310.0.350.190','v1.310.0.35.190%0A','v1.031.0.35.190','v1.310.0.35.190&pid=v1.310.0.35.190','v1.310.0.35.190&experiment=astar']){
  assert.equal(readPIDPreset(query(value)),null,value);
 }
 const rows=pidResultCSV(params,simulatePID(params)).trimEnd().split('\r\n');
 assert.equal(rows.length,PID_STEPS+2);
 assert.equal(rows[1],'v1,3.10,0.00,0.35,1.90,0.00,0,0,1.9');
 assert.match(rows.at(-1)!,/^v1,3\.10,0\.00,0\.35,1\.90,10\.00,/);
});
