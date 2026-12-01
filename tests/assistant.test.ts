import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apps,projects} from '../src/registry/apps';
import {labRegistry,virtualFiles} from '../src/registry/lab';
import {buildAssistantIndex,parseAssistantIntent,searchAssistant,isAssistantTargetAllowed} from '../src/core/assistant';
import {loadLanguage,translate,languages} from '../src/core/i18n';
const index=buildAssistantIndex(labRegistry,virtualFiles,apps);
test('assistant ranks registered project metadata and preserves provenance',()=>{
 const result=searchAssistant(index,parseAssistantIntent('Recommend projects: LiDAR'));
 assert.equal(result[0]?.record.id,'project:ros2');
 assert.ok(result.every(m=>m.record.scope==='projects'&&m.record.sources.length>0));
 assert.ok(result[0].record.sources.includes('https://github.com/'+projects.find(p=>p.id==='ros2')!.repo));
 assert.equal(searchAssistant(index,parseAssistantIntent('What is PhysVis?')).some(m=>m.record.id==='project:physvis'),true);
 assert.equal(searchAssistant(index,parseAssistantIntent('Find notes: SimulationResult')).some(m=>m.record.id==='note:physics'),true);
});
test('assistant open only returns validated exact registered targets; no arbitrary URLs or execution',()=>{
 const file=searchAssistant(index,parseAssistantIntent('open /notes/physics.mdx'));
 assert.deepEqual(file.map(m=>m.record.target),[{type:'content',app:'files',id:'/notes/physics.mdx'}]);
 const app=searchAssistant(index,parseAssistantIntent('open terminal'));
 assert.deepEqual(app.map(m=>m.record.target),[{type:'app',id:'terminal'}]);
 for(const q of ['open /etc/passwd','open https://evil.example','open javascript:alert(1)','open ../../notes/physics.mdx','rm -rf /','not-a-real-lab-topic','x'.repeat(513)])assert.deepEqual(searchAssistant(index,parseAssistantIntent(q)),[],q);
 assert.ok(index.every(record=>isAssistantTargetAllowed(record.target,labRegistry,virtualFiles,apps)));
 assert.equal(isAssistantTargetAllowed({type:'app',id:'unknown'},labRegistry,virtualFiles,apps),false);
 assert.equal(isAssistantTargetAllowed({type:'content',app:'files',id:'/etc/passwd'},labRegistry,virtualFiles,apps),false);
 assert.equal(isAssistantTargetAllowed({type:'content',app:'graph',id:'project:unknown'},labRegistry,virtualFiles,apps),false);
});
test('all nine locales recognize their explicit intent phrases and translated metadata',async()=>{
 for(const language of languages){
  await loadLanguage(language.id);
  const t=(key:string)=>translate(language.id,key);
  const localized=buildAssistantIndex(labRegistry,virtualFiles,apps,t);
  const query=t('Find projects')+': LiDAR';
  const intent=parseAssistantIntent(query,'all',t);
  assert.equal(intent.scope,'projects',language.id);
  assert.ok(searchAssistant(localized,intent).some(m=>m.record.id==='project:ros2'),language.id);
  assert.ok(searchAssistant(localized,parseAssistantIntent(t('Open')+': '+t('Settings'),'all',t)).some(m=>m.record.id==='app:settings'),language.id);
 }
});
