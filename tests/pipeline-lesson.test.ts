import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pipelineAt,pipelineAnchors,pipelineStages,pipelineSteps,defaultPipelineSettings} from '../src/apps/perception/pipeline-lesson';
import {pipelineArticle,pipelineArticles} from '../src/apps/perception/pipeline-blog';

const at=(stage:number,phase:number)=>(stage+phase)/8;
test('the teaching frame remains F001 across eight deterministic stages, and publication precedes receipt',()=>{
 const stages=pipelineAnchors.map(position=>pipelineAt(position,'stable'));
 assert.deepEqual(stages.map(s=>s.stage),pipelineStages);
 assert.ok(stages.every(s=>s.frameId==='F001'));
 assert.deepEqual([stages[3].pose?.id,stages[3].deadline],['B',20]);
 assert.ok(stages[4].minima[0]<stages[4].threshold);
 assert.ok(stages[4].minima[1]>stages[4].threshold);
 assert.equal(stages[5].handoff.guarded,'pending');
 assert.equal(stages[5].handoff.proof,null);
 assert.equal(pipelineAt(at(5,.8),'stable').handoff.guarded,'pass');
 assert.deepEqual([stages[6].published,stages[6].accepted],[false,0]);
 assert.deepEqual([pipelineAt(at(6,.6),'stable').published,pipelineAt(at(6,.6),'stable').accepted],[true,0]);
 assert.equal(stages[7].accepted,1);
 assert.deepEqual([stages[6].timing.ready,stages[6].timing.publish,stages[6].timing.receive],[17,20,22]);
 assert.equal(pipelineAt(1,'stable').acknowledged,true);
 assert.equal(pipelineAt(1,'stable').restarted,false);
});

test('a mid-validation route change or revocation remains visible and never yields publication',()=>{
 for(const [mode,reason] of [['replace','mismatch'],['revoke','revoked']] as const){
  const points=pipelineSteps(mode);
  assert.deepEqual([pipelineAt(at(5,.1),mode).handoff.route,pipelineAt(at(5,.1),mode).handoff.eligible],['V17',true]);
  const during=pipelineAt(at(5,.3),mode);
  assert.equal(during.handoff.proof,null);
  assert.equal(mode==='replace'?during.handoff.route:during.handoff.eligible,mode==='replace'?'V18':false);
  assert.deepEqual(pipelineAt(at(5,.6),mode).handoff.proof,{version:'V17',passed:true});
  assert.equal(pipelineAt(at(5,.8),mode).handoff.guarded,reason);
  assert.ok(points.every(p=>!pipelineAt(p,mode).published&&!pipelineAt(p,mode).accepted));
  assert.equal(pipelineAt(1,mode).reason,reason);
 }
});

test('an acknowledgement can be lost only after one receipt; duplicate remains one and then ACK arrives',()=>{
 const stages=pipelineSteps('restart').map(p=>pipelineAt(p,'restart'));
 const index=(predicate:(s:typeof stages[number])=>boolean)=>stages.findIndex(predicate);
 const milestones=[index(s=>s.published),index(s=>s.accepted===1),index(s=>s.ackLost),index(s=>s.restarted),index(s=>s.retried),index(s=>s.duplicate),index(s=>s.acknowledged)];
 assert.ok(milestones[0]>=0&&milestones.every((x,i)=>i===0||x>milestones[i-1]));
 assert.ok(stages.slice(milestones[1]).every(s=>s.accepted===1));
 assert.equal(pipelineAt(-1,'stable').stage,'scan');
 assert.equal(pipelineAt(Infinity,'stable').stage,'scan');
});

test('teaching parameters causally change INS, clearance and scheduler rather than the counter',()=>{
 const run=(options:Partial<typeof defaultPipelineSettings>)=>pipelineAt(1,'stable',{...defaultPipelineSettings,...options});
 assert.equal(run({wait:0,age:24}).pose?.id,'A');
 assert.equal(run({wait:18,age:5}).pose?.id,'C');
 assert.equal(run({wait:0,age:5}).reason,'pose');
 assert.equal(run({wait:0,age:5}).published,false);
 assert.equal(run({clearance:1}).reason,'clearance');
 assert.equal(run({clearance:1}).accepted,0);
 assert.equal(run({phase:19}).timing.publish,40);
 assert.equal(run({phase:19}).accepted,1);
 assert.equal(run({phase:100}).settings.phase,19);
 assert.equal(run({phase:NaN}).settings.phase,10);
});

test('blog links resolve by stable ID and reject unknown stages',()=>{
 assert.equal(new Set(pipelineArticles.map(([id])=>id)).size,6);
 assert.ok(pipelineArticles.every(([id,,,stage])=>pipelineArticle(id)?.[3]===stage&&stage<pipelineAnchors.length));
 assert.equal(pipelineArticle('not-an-article'),undefined);
});

test('LAB-02/12: absent pose or candidates cannot produce a passing V17 proof, and moving a cone invalidates it',()=>{
 const stable=pipelineAt(1,'stable');
 assert.equal(stable.handoff.proof?.passed,true);
 assert.equal(pipelineAt(1,'restart').handoff.proof?.passed,true);
 const rejected=pipelineAt(1,'stable',{coneX:-.8});
 assert.deepEqual(rejected.handoff.proof,{version:'V17',passed:false});
 assert.equal(rejected.transport.attempts,0);
 for(const settings of [{wait:0,age:1},{heightMin:.61,heightMax:.65},{clusterRadius:.05}]){
  const run=pipelineAt(1,'stable',settings);
  assert.equal(run.handoff.proof,null);
  assert.deepEqual([run.transport.attempts,run.transport.receipts,run.transport.consumed],[0,0,0]);
 }
});

test('LAB-09: independent clock reports all seven synthetic timings and tick boundary',()=>{
 const calc=pipelineAt(1,'stable').timing;
 assert.deepEqual([calc.arrival,calc.compute,calc.ready,calc.wait,calc.publish,calc.receive,calc.elapsed],[10,7,17,3,20,22,12]);
 assert.equal(pipelineAt(1,'stable',{phase:13}).timing.publish,20);
 assert.equal(pipelineAt(1,'stable',{phase:14}).timing.publish,40);
 assert.equal(pipelineAt(1,'stable',{delay:9}).timing.receive,29);
});
