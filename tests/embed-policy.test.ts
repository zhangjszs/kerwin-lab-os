import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {projects} from '../src/registry/apps';
import {embedApprovals} from '../src/registry/embed-approvals';
import {approvedFrameOrigins,resolveReviewedEmbed,validateEmbedApprovals} from '../src/core/embed-policy';
import {createBridgeSession,embedURL,isBridgeOrigin,sendTheme,sendVisibility} from '../src/core/bridge';
import type {Theme} from '../src/core/contracts';
const host='https://zhangjszs.github.io',origin='https://independent.example';
const project={id:'physvis',showcaseType:'live-web' as const,embedUrl:origin+'/app'};
const approval={projectId:project.id,embedUrl:project.embedUrl,reviewUrl:'https://github.com/owner/repo/pull/1'};
test('reviewed exact URL opt-in is required and same-origin stays denied',()=>{
 assert.equal(resolveReviewedEmbed(project,host,[]),null);
 assert.equal(resolveReviewedEmbed(project,host,[approval])?.href,origin+'/app?embed=os');
 assert.equal(resolveReviewedEmbed(project,origin,[approval]),null);
 assert.equal(resolveReviewedEmbed({...project,embedUrl:origin+'/other'},host,[approval]),null);
 assert.equal(resolveReviewedEmbed(project,host,[{...approval,reviewUrl:'https://example.com/review'}]),null);
 assert.equal(resolveReviewedEmbed(project,host,[approval,approval]),null);
 assert.throws(()=>validateEmbedApprovals([project],[]));
 assert.throws(()=>validateEmbedApprovals([], [approval]));
 assert.throws(()=>validateEmbedApprovals([project],[approval,approval]));
 assert.doesNotThrow(()=>validateEmbedApprovals([project],[approval]));
});
test('production CSP directives exactly match reviewed registry origins, currently none',()=>{
 validateEmbedApprovals(projects,embedApprovals);
 const origins=approvedFrameOrigins(embedApprovals),expected=origins.length?origins:["'none'"];
 for(const path of ['index.html','public/_headers']){
  const text=readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const directives=[...text.matchAll(/\bframe-src\s+([^;"]+)(?:;|")/g)];
  assert.equal(directives.length,1,path);
  assert.deepEqual(directives[0][1].trim().split(/\s+/).sort(),[...expected].sort(),path);
 }
 assert.equal(embedApprovals.length,0,'V1.6 does not authorize any production origin');
 assert.ok(projects.every(p=>!resolveReviewedEmbed(p,host,embedApprovals)));
});
test('bridge session requires exact origin and current source, clamps visibility and stops after disposal',()=>{
 const sent:unknown[][]=[],otherSent:unknown[][]=[];
 const first={postMessage:(...args:unknown[])=>sent.push(args)} as unknown as Window;
 const second={postMessage:(...args:unknown[])=>otherSent.push(args)} as unknown as Window;
 let current:Window|null=first;
 let state={theme:'dark' as Theme,visible:true,focused:true};
 const session=createBridgeSession(origin,()=>current,()=>state);
 const message={origin,source:first,data:{type:'APP_READY',version:1}};
 assert.equal(session.sync(),false);
 for(const event of [{...message,origin:host},{...message,source:second},{...message,data:{type:'APP_READY',version:2}},{...message,data:{type:'EXECUTE',version:1}}])assert.equal(session.receive(event),false);
 assert.equal(sent.length,0);assert.equal(session.receive(message),true);
 assert.equal(session.ready,true);
 assert.deepEqual(sent,[[{version:1,type:'OS_THEME_SYNC',theme:'dark'},origin],[{version:1,type:'OS_WINDOW_VISIBILITY',visible:true,focused:true},origin]]);
 state={theme:'light',visible:false,focused:true};assert.equal(session.sync(),true);
 assert.deepEqual(sent.at(-1),[{version:1,type:'OS_WINDOW_VISIBILITY',visible:false,focused:false},origin]);
 current=second;assert.equal(session.ready,false);assert.equal(session.sync(),false);assert.equal(session.receive(message),false);
 assert.equal(session.receive({...message,source:second}),true);
 session.dispose();assert.equal(session.sync(),false);assert.equal(session.receive({...message,source:second}),false);assert.equal(otherSent.length,2);
});
test('bridge never sends to a wildcard, insecure or noncanonical origin',()=>{
 const calls:unknown[][]=[],target={postMessage:(...args:unknown[])=>calls.push(args)} as unknown as Window;
 for(const value of ['*','http://example.com','https://example.com/path','https://user:secret@example.com','null']){
  assert.equal(isBridgeOrigin(value),false);assert.throws(()=>createBridgeSession(value,()=>target,()=>({theme:'light',visible:true,focused:true})));
  sendTheme(target,value,'light');sendVisibility(target,value,true,true);
 }
 assert.deepEqual(calls,[]);assert.throws(()=>embedURL('https://user:secret@example.com'));
});
