import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pipelineShareHref,readPerceptionLink,writePerceptionParams,standaloneLessons,perceptionScenarios} from '../src/core/perception-link';
import {contentHref} from '../src/registry/lab';

test('route parser uses one-based stages and allowlisted lessons and scenarios',()=>{
 const read=(query:string)=>readPerceptionLink(new URLSearchParams(query));
 for(const lesson of standaloneLessons)assert.deepEqual(read('open=perception&lesson='+lesson+'&scenario=restart&step=8'),{lesson});
 for(const scenario of perceptionScenarios)for(let step=1;step<=8;step++)
  assert.deepEqual(read(`open=perception&lesson=pipeline&step=${step}&scenario=${scenario}`),{lesson:'pipeline',step,scenario});
 for(const value of ['-1','0','9','01','2.0','NaN','javascript:alert(1)'])
  assert.deepEqual(read('open=perception&lesson=pipeline&step='+value+'&scenario=untrusted'),{lesson:'pipeline',step:1,scenario:'stable'});
 assert.equal(read('open=perception&lesson=alien'),undefined);
 assert.equal(read('open=workbench&lesson=pose'),undefined);
 assert.equal(read('open=perception'),undefined);
 assert.deepEqual(read('open=perception&lesson=delivery'),{lesson:'pipeline',step:8,scenario:'restart'});
});

test('routing keeps unrelated query keys and drops lesson keys outside perception',()=>{
 const params=new URLSearchParams('open=perception&theme=dark&lesson=pipeline&step=6&scenario=replace');
 writePerceptionParams(params,{lesson:'cloud'});
 assert.equal(params.toString(),'open=perception&theme=dark&lesson=cloud');
 params.set('open','workbench');
 writePerceptionParams(params,{lesson:'pipeline',step:6,scenario:'replace'});
 assert.equal(params.toString(),'open=workbench&theme=dark');
 const content=new URL(contentHref('playground','pid','https://local.invalid/?open=perception&lesson=pipeline&step=7&scenario=stable&theme=dark'));
 assert.equal(content.search,'?open=playground&theme=dark&experiment=pid');
});

test('a replay share address keeps the host and deployment path but only shares the selected stage and scenario',()=>{
 const source='https://user:password@demo.example/kerwin-lab-os/?open=perception&lesson=pose&debug=1&step=3&scenario=stable#old';
 for(const scenario of perceptionScenarios)for(let step=1;step<=8;step++){
  const shared=new URL(pipelineShareHref(source,step,scenario));
  assert.equal(shared.href,`https://demo.example/kerwin-lab-os/?open=perception&lesson=pipeline&step=${step}&scenario=${scenario}`);
  assert.deepEqual(readPerceptionLink(shared.searchParams),{lesson:'pipeline',step,scenario});
 }
});
