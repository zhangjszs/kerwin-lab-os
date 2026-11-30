import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getProjectActions,resolveProjectEmbed,isPublicHTTPS} from '../src/core/showcase';
import {projects,parseProject} from '../src/registry/apps';
test('three showcase types and existing project destinations',()=>{
 assert.equal(projects.length,5);
 for(const p of projects){const actions=getProjectActions(p);assert.equal(p.url,actions[0].href);assert.equal(actions.at(-1)?.kind,'source');assert.equal(actions.at(-1)?.href,'https://github.com/'+p.repo);assert.equal(actions.length,p.showcaseType==='live-web'?2:1);assert.equal(resolveProjectEmbed(p,'http://localhost:4173'),null)}
 const data={showcaseType:'data-report' as const,repo:'owner/repo'};
 assert.equal(getProjectActions(data)[0].kind,'source');assert.equal(getProjectActions({...data,reportUrl:'https://example.com/report'})[0].kind,'report');
 assert.equal(getProjectActions({...data,demoUrl:'https://example.com/demo',reportUrl:'https://example.com/report'})[0].kind,'demo');
 assert.equal(getProjectActions({showcaseType:'engineering-case',repo:'owner/repo',demoUrl:'https://example.com/demo'}).length,1);
});
test('inline opt-in requires independent HTTPS origin',()=>{
 const p={showcaseType:'live-web' as const,embedUrl:'https://independent.example/app'};
 assert.equal(resolveProjectEmbed(p,'https://host.example')?.href,'https://independent.example/app?embed=os');
 assert.equal(resolveProjectEmbed(p,'https://independent.example'),null);
 assert.equal(resolveProjectEmbed({...p,embedUrl:'https://zhangjszs.github.io/physical-modelvis/'},'http://localhost:4173'),null);
 assert.equal(resolveProjectEmbed({...p,embedUrl:'http://independent.example'},'https://host.example'),null);
 assert.equal(resolveProjectEmbed({...p,showcaseType:'data-report'},'https://host.example'),null);
 assert.equal(isPublicHTTPS('https://user:secret@example.com'),false);
});
test('registry rejects invalid presentation records and unsafe media',()=>{
 const original=projects[0];const {url,...record}=original;assert.throws(()=>parseProject({...record,showcaseType:'unknown'}));assert.throws(()=>parseProject({...record,demoUrl:undefined}));assert.throws(()=>parseProject({...record,demoUrl:'javascript:alert(1)'}));assert.throws(()=>parseProject({...record,embedUrl:'https://zhangjszs.github.io/anything'}));assert.throws(()=>parseProject({...record,media:{...record.media!,file:'../bad.png'}}));
});
