import assert from 'node:assert/strict';import {test} from 'node:test';
import {initialDesktop,openWindow,closeWindow,focusWindow,minimizeWindow,toggleMaximize,fitBounds,fitDesktop,updateBounds} from '../src/core/windows';
import {appById,validateRegistry} from '../src/registry/apps';import {executeCommand} from '../src/core/commands';import {embedURL,isReadyMessage} from '../src/core/bridge';
const v={width:1000,height:700};const work=appById('workbench')!,explorer=appById('explorer')!;
test('registry and cross-reference validation',()=>validateRegistry());
test('single instance, focus and stacking',()=>{let s=openWindow(initialDesktop,work,v);s=openWindow(s,explorer,v);s=openWindow(s,work,v);assert.equal(s.windows.length,2);assert.equal(s.active,'workbench');assert.ok(s.windows.find(w=>w.appId==='workbench')!.z>s.windows.find(w=>w.appId==='explorer')!.z);});
test('minimize, restore, close',()=>{let s=openWindow(openWindow(initialDesktop,work,v),explorer,v);s=minimizeWindow(s,'explorer');assert.equal(s.active,'workbench');s=focusWindow(s,'explorer');assert.equal(s.windows[1].minimized,false);s=closeWindow(s,'explorer');assert.equal(s.active,'workbench');assert.equal(s.windows.length,1)});
test('maximize preserves restore bounds',()=>{let s=openWindow(initialDesktop,work,v);const b=s.windows[0];s=toggleMaximize(s,'workbench');assert.equal(s.windows[0].maximized,true);s=updateBounds(s,'workbench',{x:1,y:1,width:400,height:400},v);s=toggleMaximize(s,'workbench');assert.equal(s.windows[0].x,b.x);assert.equal(s.windows[0].width,b.width);});
test('clamp offscreen and mobile bounds',()=>{assert.deepEqual(fitBounds({x:-20,y:900,width:999,height:999},{width:390,height:700}),{x:0,y:0,width:390,height:700});});
test('terminal commands are allowlisted',()=>{assert.equal(executeCommand('open physvis').open,'physvis');assert.equal(executeCommand('rm -rf /').open,undefined);assert.equal(executeCommand('clear').clear,true);assert.match(executeCommand('ls projects').text,/physvis\//);assert.equal(executeCommand('ls projects').text,executeCommand('ls /projects').text);assert.match(executeCommand('apps').text,/terminal/);});
test('embed URL preserves query, rejects non-HTTPS',()=>{assert.equal(embedURL('https://example.com/?a=1').href,'https://example.com/?a=1&embed=os');assert.throws(()=>embedURL('http://example.com'));});
test('bridge rejects wrong origin, source, version and event',()=>{const w={} as Window;const valid={origin:'https://example.com',source:w,data:{type:'APP_READY',version:1}};assert.equal(isReadyMessage(valid,valid.origin,w),true);assert.equal(isReadyMessage({...valid,origin:'https://evil.example'},valid.origin,w),false);assert.equal(isReadyMessage({...valid,source:{} as Window},valid.origin,w),false);assert.equal(isReadyMessage({...valid,data:{type:'APP_READY',version:2}},valid.origin,w),false);assert.equal(isReadyMessage({...valid,data:{type:'unknown',version:1}},valid.origin,w),false);});

import {decodeLayout,encodeLayout} from '../src/core/layout';
import {createWorkspaceSearch,searchWorkspace} from '../src/core/search';
import {apps,projects} from '../src/registry/apps';
test('search supports IDs, names, tags and project metadata',()=>{
 assert.equal(searchWorkspace('',apps,projects).apps.length,apps.length);
 assert.equal(searchWorkspace('driving perception',apps,projects).apps[0].id,'perception');
 assert.equal(searchWorkspace('',apps,projects).projects.length,0);
 assert.equal(searchWorkspace('physvis',apps,projects).apps[0].id,'physvis');
 assert.equal(searchWorkspace('three.js',apps,projects).projects[0].id,'physvis');
 assert.equal(searchWorkspace('scientific simulation',apps,projects).apps[0].id,'physvis');
 assert.equal(searchWorkspace('not-a-match',apps,projects).apps.length,0);
});
test('layout round trip, stacking and bounds validation',()=>{
 let state=openWindow(openWindow(initialDesktop,work,v),explorer,v);
 state=minimizeWindow(state,'workbench');state=toggleMaximize(state,'explorer');
 const decoded=decodeLayout(encodeLayout(state),new Set(['workbench','explorer']),v)!;
 assert.equal(decoded.active,'explorer');assert.equal(decoded.windows.length,2);
 assert.equal(decoded.windows[0].minimized,true);assert.equal(decoded.windows[1].maximized,true);
 assert.equal(decoded.nextZ,3);
 const tiny=decodeLayout(encodeLayout(state),new Set(['workbench','explorer']),{width:390,height:700})!;
 assert.ok(tiny.windows.every(w=>w.x+w.width<=390));
});
test('layout rejects corrupt versions, external IDs, duplicate and invalid bounds',()=>{
 const allowed=new Set(['workbench']);assert.equal(decodeLayout('broken',allowed,v),null);
 assert.equal(decodeLayout('{"version":2,"windows":[]}',allowed,v),null);
 const valid={...openWindow(initialDesktop,work,v).windows[0],z:50000};
 const state=decodeLayout(JSON.stringify({version:1,active:'evil',windows:[{...valid,appId:'evil'},valid,valid,{...valid,width:-1}]}),allowed,v)!;
 assert.equal(state.windows.length,1);assert.equal(state.active,'workbench');assert.equal(state.windows[0].z,1);
 assert.equal(decodeLayout(JSON.stringify({version:1,windows:[{...valid,appId:'homepage'}]}),allowed,v),null);
});
test('terminal appearance commands are strictly allowlisted',()=>{
 assert.equal(executeCommand('theme dark').theme,'dark');
 assert.equal(executeCommand('theme system').theme,undefined);
 assert.equal(executeCommand('wallpaper dune').wallpaper,'dune');
 assert.equal(executeCommand('wallpaper https://example.com').wallpaper,undefined);
 assert.match(executeCommand('find three.js').text,/PhysVis/);
 assert.equal(executeCommand('find three.js').open,undefined);
});

import {currentWorkspace,workspaceOf,switchWorkspace,moveWindow,snapWindow,effectiveBounds,resizeBounds,cycleWindow} from '../src/core/windows';
test('three workspaces isolate focus and retain one global instance',()=>{
 let s=openWindow(initialDesktop,work,v);s=switchWorkspace(s,1);assert.equal(s.active,null);
 s=openWindow(s,explorer,v);assert.equal(workspaceOf(s.windows[1]),1);
 s=openWindow(s,work,v);assert.equal(currentWorkspace(s),0);assert.equal(s.windows.length,2);
 s=moveWindow(s,'workbench',2);assert.equal(currentWorkspace(s),2);assert.equal(s.active,'workbench');
 s=minimizeWindow(s,'workbench');assert.equal(s.active,null);
 s=switchWorkspace(s,1);assert.equal(s.active,'explorer');s=switchWorkspace(s,0);assert.equal(s.active,null);
});
test('snap preserves floating geometry; resize and maximize stay bounded',()=>{
 let s=openWindow(initialDesktop,work,v);const w=s.windows[0];
 s=snapWindow(s,'workbench','right',v);assert.deepEqual(effectiveBounds(s.windows[0],v),{x:500,y:0,width:500,height:700});
 s=toggleMaximize(s,'workbench');s=toggleMaximize(s,'workbench');assert.equal(s.windows[0].snap,'right');
 s=snapWindow(s,'workbench',undefined,v);assert.deepEqual(effectiveBounds(s.windows[0],v),fitBounds(w,v));
 const b={x:100,y:100,width:500,height:400};assert.deepEqual(resizeBounds(b,'nw',-200,500,v),{x:0,y:260,width:600,height:240});
 assert.equal(snapWindow(s,'workbench','left',{width:600,height:700}),s);
});
test('workspace layout migration, snap and cycle semantics',()=>{
 let s=openWindow(openWindow(initialDesktop,work,v),explorer,v);s=cycleWindow(s);assert.equal(s.active,'workbench');s=cycleWindow(s,true);assert.equal(s.active,'explorer');
 s=moveWindow(s,'explorer',2);s=snapWindow(s,'explorer','left',v);
 const decoded=decodeLayout(encodeLayout(s),new Set(['workbench','explorer']),v)!;assert.equal(currentWorkspace(decoded),2);assert.equal(decoded.active,'explorer');assert.equal(decoded.windows[1].snap,'left');
 const old=decodeLayout(JSON.stringify({version:1,active:'workbench',windows:[{...s.windows[0],workspace:undefined}]}),new Set(['workbench']),v)!;assert.equal(currentWorkspace(old),0);assert.equal(old.active,'workbench');
});

test('V0.5 project app registration preserves public preview delivery',()=>{
 for(const id of ['ros2','guidance','weibo']){
  const a=appById(id)!;const p=projects.find(p=>p.id===id)!;
  assert.equal(a.mode,'project');assert.equal(a.dock,undefined);assert.equal(a.id,p.appId);
  assert.equal(p.embedUrl,undefined);assert.equal(a.url,undefined);
  assert.equal(executeCommand('open '+id).open,id);
  let s=openWindow(initialDesktop,a,v);s=openWindow(s,a,v);assert.equal(s.windows.length,1);
 }
 assert.equal(appById('physvis')?.mode,'embed');assert.equal(appById('homepage')?.mode,'external');
 validateRegistry();
});

import manifest from '../package.json';
import {APP_VERSION} from '../src/core/version';
test('V0.6 runtime version is derived from the manifest',()=>{
 assert.equal(APP_VERSION,manifest.version);
 assert.equal(executeCommand('about').text,'Kerwin Lab OS v'+manifest.version+' · Public browser workspace. No shell or remote execution.');
});
test('V0.6 application icons are distinct',()=>{
 assert.equal(new Set(apps.map(a=>a.icon)).size,apps.length);
 assert.deepEqual(['ros2','guidance','weibo'].map(id=>appById(id)?.icon),['robotics','guidance','analytics']);
});

test('every native and project application uses a six-digit hexadecimal color',()=>{
 assert.equal(appById('engineeringlab')?.color,'#2563eb');
 assert.ok(apps.every(a=>/^#[0-9a-f]{6}$/i.test(a.color)));
 for(const project of projects.filter(p=>p.appId&&p.appId!=='physvis'))assert.equal(appById(project.appId!)?.color,project.color);
 const app=appById('engineeringlab')!,original=app.color;
 try{
  for(const invalid of ['blue','#abc','#2563eb80','rgb(1,2,3)','#gggggg','']){
   app.color=invalid;
   assert.throws(()=>validateRegistry(),/Invalid app color: engineeringlab/);
  }
 }finally{app.color=original}
 assert.doesNotThrow(()=>validateRegistry());
});

import {contactLinks,profile} from '../src/registry/profile';
test('native utilities are registered, searchable and accessible through allowlisted commands',()=>{
 for(const id of ['contacts','calculator','texteditor','systemmonitor','clocks','imageviewer','documentviewer','softwarecenter','notifications','engineeringcalc','codeeditor']){
  assert.equal(appById(id)?.mode,'native');assert.equal(executeCommand('open '+id).open,id);assert.equal(searchWorkspace(id,apps,projects).apps[0].id,id);
 }
});
test('owner links share the public registry and do not invent social accounts',()=>{
 assert.equal(new Set(contactLinks.map(link=>link.href)).size,contactLinks.length);
 assert.equal(contactLinks.find(link=>link.label==='Email')?.href,'mailto:'+profile.email);
 assert.equal(contactLinks.find(link=>link.label==='GitHub profile')?.href,profile.github);
 assert.ok(contactLinks.every(link=>link.href.startsWith('https://')||link.href==='mailto:'+profile.email));
 assert.ok(!contactLinks.some(link=>link.href.startsWith('https://x.com/')));
});

test('unchanged desktop fit keeps state and window identity',()=>{
 const s=openWindow(openWindow(initialDesktop,work,v),explorer,v);
 assert.equal(fitDesktop(s,v),s);
 const tight={width:450,height:300};
 const fit=fitDesktop(s,tight);
 assert.notEqual(fit,s);
 assert.deepEqual(fit.windows.map(w=>[w.width,w.height]),[[450,300],[450,300]]);
 assert.equal(fitDesktop(fit,tight),fit);
});
test('compiled search keeps localized ranking, stable order and separate locales',()=>{
 const text:Record<string,string>={Workbench:'工作台',Projects:'项目工作台'};
 let translations=0;
 const en=createWorkspaceSearch(apps,projects);
 const zh=createWorkspaceSearch(apps,projects,key=>{translations++;return text[key]??key});
 assert.equal(zh(' ').apps.length,apps.length);
 assert.equal(translations,0);
 assert.equal(zh('  工作台 ').apps[0]?.id,'workbench');
 const indexed=translations;
 assert.equal(zh('项目工').apps[0]?.id,'explorer');
 assert.equal(zh('工作台').apps[0]?.id,'workbench');
 assert.equal(translations,indexed);
 assert.deepEqual(en('工作台').apps,[]);
 assert.deepEqual(zh('three.js').projects.map(p=>p.id),['physvis']);
});

test('no-op fitted geometry preserves desktop identity',()=>{
 const state=openWindow(initialDesktop,work,v),old=state.windows[0];
 assert.equal(updateBounds(state,'missing',old,v),state);
 assert.equal(updateBounds(state,'workbench',old,v),state);
 const clipped=updateBounds(state,'workbench',{...old,x:-100},v);
 assert.equal(updateBounds(clipped,'workbench',{...old,x:-10},v),clipped);
});

test('HUAT Labwork is a searchable native portal without an embed URL',()=>{
 const app=appById('huatlab');
 assert.equal(app?.mode,'native');
 assert.equal(app?.url,undefined);
 assert.equal(searchWorkspace('HUAT Labwork',apps,projects).apps[0].id,'huatlab');
 assert.equal(executeCommand('open huatlab').open,'huatlab');
});
