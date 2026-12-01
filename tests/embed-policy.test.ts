import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {projects} from '../src/registry/apps';
import {embedApprovals} from '../src/registry/embed-approvals';
import {approvedFrameOrigins,isIndependentEmbedURL,resolveReviewedEmbed,validateEmbedApprovals} from '../src/core/embed-policy';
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
test('even an approved URL is forbidden on the same runtime or public OS origin',()=>{
 for(const sameHost of [host,origin,'https://future-os.example:8443']){
  const sameProject={...project,embedUrl:sameHost+'/independent-path'};
  const sameApproval={...approval,embedUrl:sameProject.embedUrl};
  assert.equal(resolveReviewedEmbed(sameProject,sameHost,[sameApproval]),null);
  assert.throws(()=>validateEmbedApprovals([sameProject],[sameApproval],sameHost),/Invalid reviewed embed approval/);
  assert.equal(isIndependentEmbedURL(new URL(sameProject.embedUrl),sameHost),false);
 }
 const canonical={...project,embedUrl:'https://INDEPENDENT.example:443/other-path'};
 const canonicalApproval={...approval,embedUrl:canonical.embedUrl};
 assert.equal(resolveReviewedEmbed(canonical,origin,[canonicalApproval]),null);
 assert.throws(()=>validateEmbedApprovals([canonical],[canonicalApproval],origin));
 // The public OS origin remains forbidden on an alternate runtime host.
 const publicProject={...project,embedUrl:host+'/other-app'};
 assert.equal(resolveReviewedEmbed(publicProject,origin,[{...approval,embedUrl:publicProject.embedUrl}]),null);
 assert.equal(isIndependentEmbedURL(new URL('blob:https://independent.example/id'),host),false);
 assert.equal(isIndependentEmbedURL(new URL('https://user:secret@independent.example'),host),false);
 assert.equal(isIndependentEmbedURL(new URL(project.embedUrl),'null'),false);
 assert.equal(isIndependentEmbedURL(new URL(project.embedUrl),host+'/path'),false);
 assert.equal(isIndependentEmbedURL(new URL(project.embedUrl),'http://localhost:4173'),true);
 assert.equal(isIndependentEmbedURL(new URL(project.embedUrl),host),true);
});
function assertFrameSources(csp:string,origins:readonly string[],label:string){
 const directives=[...csp.matchAll(/\bframe-src\s+([^;"]+)(?:;|"|$)/gi)];
 assert.equal(directives.length,1,label);
 assert.deepEqual(directives[0][1].trim().split(/\s+/).sort(),origins.length?[...origins].sort():["'none'"],label);
}
test('CSP exact-origin gate detects missing, extra, wildcard, self and duplicate directives',()=>{
 const origins=approvedFrameOrigins([approval,{...approval,projectId:'another',embedUrl:origin+'/another'},{...approval,projectId:'third',embedUrl:'https://second.example/path'}]);
 assert.deepEqual(origins,[origin,'https://second.example']);
 assert.doesNotThrow(()=>assertFrameSources("default-src 'self'; frame-src https://second.example "+origin+";",origins,'fixture'));
 assert.doesNotThrow(()=>assertFrameSources("frame-src 'none'",[],'empty'));
 for(const csp of ["default-src 'self';","frame-src "+origin+";","frame-src *;","frame-src 'self' "+origins.join(' ')+";","frame-src "+origins.join(' ')+" https://extra.example;","frame-src "+origins.join(' ')+"; frame-src 'none';","frame-src 'none';"]){
  assert.throws(()=>assertFrameSources(csp,origins,'fixture'));
 }
 assert.throws(()=>assertFrameSources("frame-src 'self';",[],'empty'));
});
test('production CSP directives exactly match reviewed registry origins, currently none',()=>{
 validateEmbedApprovals(projects,embedApprovals);
 const origins=approvedFrameOrigins(embedApprovals);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const policies=[...html.matchAll(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"[^>]*>/gi)];
 assert.equal(policies.length,1,'index.html must have exactly one CSP meta');
 assertFrameSources(policies[0][1],origins,'index.html');
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
 const headerPolicies=[...headers.matchAll(/^\s*Content-Security-Policy:[ \t]*([^\r\n]+)$/gim)];
 assert.equal(headerPolicies.length,1,'public/_headers must have exactly one CSP header');
 assertFrameSources(headerPolicies[0][1],origins,'public/_headers');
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
