// Default: actual public Pages deployment. Explicit --candidate: local built preview, never deployment evidence.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,expect} from '@playwright/test';
import {verificationTarget} from './verification-target.mjs';
const {root,label}=verificationTarget(process.argv.slice(2));
const {version}=JSON.parse(await readFile('package.json','utf8'));
// Keep earlier release regressions active as the manifest version advances.
assert.match(version,/^\d+\.\d+\.\d+$/);
const currentVersion=version.split('.').map(Number);
function atLeast(target){
 const required=target.split('.').map(Number);
 for(let i=0;i<3;i++){if(currentVersion[i]!==required[i])return currentVersion[i]>required[i];}
 return true;
}
const commit=process.env.GITHUB_SHA;
assert.match(commit??'',/^[a-f0-9]{40}$/);
async function verifyManifest(){
 const url=new URL('release.json',root);url.searchParams.set('revision',commit);
 const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 assert.ok(response.ok,'Public release manifest unavailable');
 const manifest=await response.json();assert.equal(manifest.version,version);assert.equal(manifest.commit,commit);
}
const linkOnlyRelease=version==='2.0.0'||version==='3.0.0';
if(linkOnlyRelease){
 assert.deepEqual(JSON.parse(await readFile('src/registry/embed-approvals.json','utf8')),[]);
}
async function verifyLinkOnlyPhysVis(page){
 const deepLink=new URL(root);
 deepLink.searchParams.set('open','physvis');
 deepLink.searchParams.set('revision',commit);
 const response=await page.goto(deepLink.href,{waitUntil:'domcontentloaded'});
 assert.ok(response?.ok(),'PhysVis link-only desktop entry failed to load');
 const policies=await page.locator('meta[http-equiv]').evaluateAll(tags=>tags
  .filter(tag=>tag.getAttribute('http-equiv')?.toLowerCase()==='content-security-policy')
  .map(tag=>tag.getAttribute('content')??''));
 const directives=policies.flatMap(policy=>policy.split(';')).map(part=>part.trim())
  .filter(part=>/^frame-src(?:\s|$)/i.test(part));
 assert.deepEqual(directives,["frame-src 'none'"]);
 await expect(page.getByRole('link',{name:'Open online demo'}))
  .toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/',{timeout:20000});
 await expect(page.getByRole('link',{name:'Read project introduction'}))
  .toHaveAttribute('href','https://zhangjszs.github.io/projects/physvis/');
 await expect(page.getByRole('button',{name:'Open inline',exact:true})).toHaveCount(0);
 await expect(page.locator('iframe')).toHaveCount(0);
 console.log('Verified v'+version+' PhysVis link-only boundary: empty approvals, frame-src none, no inline action or iframe.');
}
await verifyManifest();
const browser=await chromium.launch({headless:true});
try{
 const desktop=await browser.newContext({locale:'en-US',viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 try{
  const page=await desktop.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=new URL(root);url.searchParams.set('revision',commit);
  assert.ok((await page.goto(url.href,{waitUntil:'domcontentloaded'}))?.ok());
  await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible({timeout:20000});
  await expect(page.locator('#window-workbench .app-footer')).toContainText(version);
  const hero=page.locator('#window-workbench .hero-actions');
  await expect(hero.getByRole('button')).toHaveCount(2);
  await expect(hero.getByRole('button',{name:'Open Engineering Lab',exact:true})).toBeVisible();
  await expect(hero.getByRole('button',{name:'Browse projects',exact:true})).toBeVisible();
  await expect(page.locator('#window-workbench').locator('.workbench-quick-links').getByRole('button',{name:'Try the driving demo',exact:true})).toBeVisible();
  const experimentPage=await desktop.newPage();
  try{
   assert.ok((await experimentPage.goto(url.href,{waitUntil:'domcontentloaded'}))?.ok());
   await experimentPage.getByRole('button',{name:'Try an A* experiment'}).click();
   const experiment=experimentPage.locator('#window-playground');
   await expect(experiment.locator('[data-metric="path"]')).toHaveText('13');
   await experiment.getByRole('button',{name:'Compare A* and uniform-cost search'}).click();
   await expect(experiment.locator('[data-comparison-algorithm="astar"] td').last()).toHaveText('23');
   await expect(experiment.locator('[data-comparison-algorithm="uniform"] td').last()).toHaveText('81');
   await experiment.getByRole('button',{name:'Close the wall gap'}).click();
   await expect(experiment.getByText('No reachable path.')).toBeVisible();
   await experiment.getByRole('button',{name:'Reopen the wall gap'}).click();
   await expect(experiment.locator('[data-metric="path"]')).toHaveText('13');
   await experiment.getByRole('button',{name:'PID control',exact:true}).click();
   await experiment.getByRole('slider',{name:'KP'}).fill('3.1');
   const response=await experiment.locator('[data-computed-response]').getAttribute('points');
   const pidUrl=await experiment.getByRole('textbox',{name:'PID experiment link'}).inputValue();
   assert.equal(new URL(pidUrl).searchParams.get('pid'),'v1.310.100.20.100');
   assert.ok((await experimentPage.goto(pidUrl,{waitUntil:'domcontentloaded'}))?.ok());
   await expect(experiment.getByRole('slider',{name:'KP'})).toHaveValue('3.1');
   await expect(experiment.locator('[data-computed-response]')).toHaveAttribute('points',response);
  }finally{await experimentPage.close()}

  const perceptionPage=await desktop.newPage();
  try{
   assert.ok((await perceptionPage.goto(url.href,{waitUntil:'domcontentloaded'}))?.ok());
   await perceptionPage.locator('#window-workbench').getByRole('button',{name:'Try the driving demo',exact:true}).click();
   await expect(perceptionPage).toHaveURL(/open=perception/);
   const scene=perceptionPage.locator('#window-perception');
   await expect(scene.getByRole('heading',{name:'Driving Perception'})).toBeVisible({timeout:20000});
   await expect(scene.getByText(/not real vehicle data/)).toBeVisible();
   const flow=scene.locator('#perception-pipeline');
   await expect(flow).toHaveAttribute('data-pipeline-stage','scan');
   await scene.getByRole('button',{name:'One frame through the full pipeline',exact:true}).click();
   await expect(flow.getByRole('heading',{level:2})).toBeFocused();
   await flow.getByRole('button',{name:'Play full pipeline'}).click();
   await expect(flow).toHaveAttribute('data-pipeline-stage','recovery',{timeout:20000});
   await expect(flow).toHaveAttribute('data-pipeline-playing','false',{timeout:20000});
   await expect(flow.locator('[data-pipeline-receipts]')).toHaveText('Acknowledgement received');
   await expect(scene.locator('iframe')).toHaveCount(0);
   await expect(scene.locator('[data-scene-status]')).toBeVisible();
   await expect(scene.locator('[data-scene-scan]')).toHaveAttribute('role','img');
   if(await scene.locator('[data-perception-scene]').getAttribute('data-state')==='ready'){
    await expect(scene.getByRole('img',{name:/Vehicle-frame point cloud/})).toBeVisible();
    await expect(scene.locator('[data-scene-scan]')).toHaveAttribute('data-scan-samples',/^[1-9][0-9]{2,}$/);
    const step=scene.locator('[data-scene-step]');
    const pause=scene.locator('[data-scene-pause]');
    if(await pause.getAttribute('aria-pressed')!=='true')await pause.click();
    await expect(step).toBeEnabled();
    const time=scene.locator('[data-scene-observation]');
    const before=parseFloat(await time.innerText());
    await step.click();
    assert.ok(Math.abs(parseFloat(await time.innerText())-before-.125)<.002);
   }
   const walkthrough=scene.locator('.cloud-lesson:has([data-cloud-frame])');
   await scene.getByRole('button',{name:'Point cloud walkthrough'}).click();
   const frame=walkthrough.locator('[data-cloud-frame]');
   await expect(frame).toHaveAttribute('data-cloud-frame','synthetic-01');
   await walkthrough.getByRole('button',{name:'Advance one step'}).click();
   await expect(walkthrough.locator('[data-cloud-stage="1"]')).toHaveAttribute('aria-pressed','true');
   assert.ok(await frame.locator('[data-cloud-rejected]').count());
   await walkthrough.locator('[data-cloud-stage="2"]').click();
   await walkthrough.getByRole('button',{name:'Candidate 1',exact:true}).click();
   await expect(frame.locator('[data-cloud-selected]')).toHaveCount(3);
   await walkthrough.locator('summary').click();
   await walkthrough.getByRole('button',{name:'Grid + union–find'}).click();
   await expect(walkthrough.locator('[data-cloud-match]')).toBeVisible();
   await expect(walkthrough.getByText('7.40 → 0.80 ms')).toBeVisible();
   const sync=scene.locator('.pose-lesson');
   await expect(sync.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','B');
   await sync.getByRole('slider',{name:'Wait budget'}).fill('0');
   await expect(sync.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','A');
   await sync.getByRole('slider',{name:'Maximum pose age'}).fill('5');
   await expect(sync.locator('[data-pose-selected]')).toHaveText('No eligible pose');
   await sync.getByRole('button',{name:'Play walkthrough'}).click();
   await expect(sync.locator('[data-pose-cursor]')).toHaveCount(1);
   await sync.getByRole('button',{name:'Pause',exact:true}).click();
   const clearance=scene.locator('.path-lesson');
   await expect(clearance.locator('[data-path-verdict]')).toHaveAttribute('data-path-verdict','reject');
   await clearance.getByRole('button',{name:'Offset candidate'}).click();
   await expect(clearance.locator('[data-path-verdict]')).toHaveAttribute('data-path-verdict','pass');
   const handoff=scene.locator('.handoff-lesson');
   const advance=handoff.getByRole('button',{name:'Advance one step'});
   for(let i=0;i<4;i++)await advance.click();
   await expect(handoff.locator('[data-handoff-route]')).toHaveText('V18');
   await expect(handoff.locator('[data-handoff-proof]')).toHaveText('V17 · PASS');
   await expect(handoff.locator('[data-handoff-guarded]')).toHaveAttribute('data-handoff-guarded','mismatch');
   const latency=scene.locator('.latency-lesson');
   await expect(latency.locator('[data-latency-elapsed]')).toHaveText(['20 ms','20 ms']);
   await latency.getByRole('slider',{name:'Input arrival within the cycle'}).fill('10');
   await expect(latency.locator('[data-latency-elapsed]')).toHaveText(['32 ms','12 ms']);
   await scene.getByRole('button',{name:'View ROS 2 project'}).click();
   const project=perceptionPage.locator('#window-ros2');
   await expect(project.getByText('My contribution',{exact:true})).toBeVisible();
   await expect(project.getByText(/They do not validate the real car/)).toBeVisible();
   await expect(project.getByRole('link',{name:'Read project introduction'})).toHaveAttribute('href','https://zhangjszs.github.io/projects/ros2-lts-final/');
   await expect(project.locator('.preview-activity')).not.toHaveAttribute('open','');
  }finally{await perceptionPage.close()}

  const portalPage=await desktop.newPage();
  try{
   const portalURL=new URL(root);portalURL.searchParams.set('revision',commit);portalURL.searchParams.set('open','huatlab');
   assert.ok((await portalPage.goto(portalURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const portal=portalPage.locator('#window-huatlab');
   await expect(portal.getByRole('heading',{name:'HUAT Labwork'})).toBeVisible({timeout:20000});
   await expect(portal.getByRole('link',{name:'Enter the Win7 lab'})).toHaveAttribute('href','https://huat-kerwin-labwork.pages.dev/');
   await expect(portal.getByRole('link',{name:'Browse university projects'})).toHaveAttribute('href','https://huat-kerwin-labwork.pages.dev/projects/');
   await expect(portalPage.locator('iframe')).toHaveCount(0);
  }finally{await portalPage.close()}


  if(atLeast('1.1.1')){
   await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
   assert.equal(await page.evaluate(()=>localStorage.getItem('lab-os-boot-seen')),'true');
   await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
   await expect(page.getByRole('checkbox',{name:'Startup animation'})).toBeChecked();
   await page.getByRole('combobox',{name:'Startup style'}).selectOption('verbose');
   await page.getByRole('checkbox',{name:'Startup animation'}).uncheck();
   await page.reload();
   await expect(page.getByRole('checkbox',{name:'Startup animation'})).not.toBeChecked();
   await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
  }
  if(atLeast('1.2.0')){
   const graphURL=new URL(root);graphURL.searchParams.set('open','graph');graphURL.searchParams.set('node','project:physvis');graphURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(graphURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const graph=page.locator('#window-graph');await expect(graph.getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible({timeout:20000});
   await graph.getByRole('button',{name:'Open in OS'}).click();await expect(page.locator('#window-explorer .project-preview')).toBeVisible();await expect(page).toHaveURL(/project=physvis/);
   const noteURL=new URL(root);noteURL.searchParams.set('open','notebook');noteURL.searchParams.set('note','physics');noteURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(noteURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   await expect(page.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
  }
  if(atLeast('1.3.0')){
   const missionURL=new URL(root);missionURL.searchParams.set('open','mission');missionURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(missionURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const mission=page.locator('#window-mission');
   await expect(mission.getByRole('heading',{name:'Mission Control'})).toBeVisible({timeout:20000}).catch(async error=>{
    console.error('Mission deep-link diagnostic:',page.url(),await mission.innerText({timeout:1000}).catch(()=>'(window missing)'));
    throw error;
   });
   await expect(mission.locator('.engineering-card')).toHaveCount(5,{timeout:20000});
   await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');await expect(mission.locator('.engineering-card')).toHaveCount(1);
   await expect(mission.locator('[data-feed-kind="ci"] [data-feed-status]')).toBeVisible();await expect(mission.locator('[data-feed-kind="deployment"] [data-feed-status]')).toBeVisible();
   await mission.getByRole('button',{name:'Journey',exact:true}).click();
   const journey=page.locator('#window-journey');await expect(journey.getByRole('heading',{name:'Journey'})).toBeVisible();
   await journey.getByRole('combobox',{name:'Project'}).selectOption('physvis');await journey.getByRole('combobox',{name:'Event type'}).selectOption('ci');
   await journey.getByRole('combobox',{name:'Time range'}).selectOption('30');
   await journey.getByText('Source availability').click();
   await expect(journey.locator('.engineering-source-row')).toHaveCount(1);
  }
  if(atLeast('1.4.0')){
   const filesURL=new URL(root);filesURL.searchParams.set('open','files');filesURL.searchParams.set('path','/notes/physics.mdx');filesURL.searchParams.set('revision',commit);
   const files=page.locator('#window-files'),assetProblems=[],errorStart=errors.length;
   const rememberAsset=(href,problem)=>{
    const url=new URL(href),base=new URL('assets/',root);
    if(url.origin===base.origin&&url.pathname.startsWith(base.pathname)&&url.pathname.endsWith('.js')){
     assetProblems.push({name:url.pathname.slice(base.pathname.length),problem});
     if(assetProblems.length>8)assetProblems.shift();
    }
   };
   const onFailed=request=>rememberAsset(request.url(),request.failure()?.errorText??'request failed');
   const onResponse=response=>{if(response.status()>=400)rememberAsset(response.url(),response.status());};
   page.on('requestfailed',onFailed);
   page.on('response',onResponse);
   try{
    assert.ok((await page.goto(filesURL.href,{waitUntil:'domcontentloaded'}))?.ok());
    await expect(files.locator('.files-preview pre')).toContainText('# Physics engine & visualization',{timeout:20000});
   }catch(error){
    const state=await page.locator('body').evaluate(body=>{
     const filesWindow=body.querySelector('#window-files'),preview=filesWindow?.querySelector('.files-preview');
     return {windowPresent:!!filesWindow,directory:filesWindow?.querySelector('.files-location code')?.textContent,
      selectedPath:preview?.querySelector('code')?.textContent,
      previewState:preview?.querySelector('pre')?'text':preview?.querySelector('p')?.textContent??'missing'};
    },undefined,{timeout:1000}).catch(()=>({unavailable:true}));
    console.error('Files deep-link diagnostic:',JSON.stringify({state,assetProblems,pageErrors:errors.slice(errorStart, errorStart+5).map(message=>message.slice(0,180))}));
    throw error;
   }finally{
    page.off('requestfailed',onFailed);
    page.off('response',onResponse);
   }
   await files.getByRole('button',{name:'List view'}).click();await expect(files.locator('.files-items')).toHaveClass(/list/);
   await files.getByRole('button',{name:'Up',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/');
   await files.getByRole('button',{name:'Back',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/notes');
  }
  if(atLeast('1.5.0')){
   const assistantURL=new URL(root);assistantURL.searchParams.set('open','assistant');assistantURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(assistantURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const assistant=page.locator('#window-assistant');await expect(assistant.getByRole('heading',{name:'Lab Assistant'})).toBeVisible({timeout:20000});
   await assistant.getByRole('button',{name:'Recommend projects: LiDAR',exact:true}).click();
   const project=assistant.locator('[data-resource-id="project:ros2"]');await expect(project).toBeVisible();await expect(project.getByRole('link',{name:/Source/}).first()).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
   const input=assistant.getByRole('textbox',{name:'Ask Lab Assistant'});await input.fill('Open: /etc/passwd');await input.press('Enter');await expect(assistant.locator('.assistant-result')).toHaveCount(0);
   await input.fill('Open: /notes/physics.mdx');await input.press('Enter');await assistant.locator('[data-resource-id="file:/notes/physics.mdx"]').getByRole('button',{name:'Open in OS'}).click();await expect(page.locator('#window-files .files-preview pre')).toContainText('# Physics engine & visualization');
  }
  // These apps are already present on main, including builds labeled 1.5.0.
  // Do not gate their probes on the still-pending formal release bump.
  const playgroundURL=new URL(root);playgroundURL.searchParams.set('open','playground');playgroundURL.searchParams.set('experiment','astar');playgroundURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(playgroundURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const playground=page.locator('#window-playground');
  await expect(playground.getByRole('heading',{name:'A* path planning'})).toBeVisible({timeout:20000});
  await expect(playground.locator('[data-metric="path"]')).toHaveText('13');
  await playground.getByRole('combobox',{name:'Algorithm'}).selectOption('uniform');
  await expect(playground.locator('[data-metric="path"]')).toHaveText('13');
  await playground.getByRole('combobox',{name:'Scenario'}).selectOption('blocked');
  await expect(playground.getByText('No reachable path.')).toBeVisible();
  await expect(playground.locator('[data-computed-path]')).toHaveCount(0);
  await playground.getByRole('button',{name:'Reset experiment'}).click();
  await expect(playground.locator('[data-metric="path"]')).toHaveText('13');
  const labURL=new URL(root);labURL.searchParams.set('open','engineeringlab');labURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(labURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const lab=page.locator('#window-engineeringlab');
  await expect(lab.getByRole('heading',{name:'Engineering Lab'})).toBeVisible({timeout:20000});
  await expect(lab.locator('[data-metric="best_valid_lap_time_s"] td')).toHaveText(['15.02','19.16','+4.14']);
  await expect(lab.locator('[data-metric="collision_events"] td')).toHaveText(['15','8','-7']);
  await expect(lab.getByRole('link',{name:'Baseline JSON'})).toHaveAttribute('href',/24bb439805222c1357a3bb31e0f75c307e6fbccd\/benchmarks\/baseline\/trackdrive\.trackdrive-loop\.v1\.json$/);
  await expect(lab.getByText('Published simulator baseline and profiler records; not field measurements.')).toBeVisible();
  await lab.getByRole('button',{name:'Track geometry',exact:true}).click();
  await expect(lab.locator('[data-track-cone]')).toHaveCount(250);
  await expect(lab.getByRole('img',{name:'Archived simulated cone layout'})).toBeVisible();
  await lab.getByRole('button',{name:/A\* path planning/}).click();
  await expect(page.locator('#window-playground [data-metric="path"]')).toHaveText('13');
  await expect(page).toHaveURL(/experiment=astar/);
  await expect(page.locator('iframe')).toHaveCount(0);
  const playgroundWindow=page.locator('#window-playground');
  await expect(playgroundWindow).toBeFocused();
  await page.keyboard.press('Control+Alt+o');
  const overview=page.getByRole('dialog',{name:'Activities overview'});
  await expect(overview.getByRole('button',{name:'Close Activities'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(overview.getByRole('button',{name:/Workspace 3/})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(overview).toHaveCount(0);
  await expect(playgroundWindow).toBeFocused();
  await page.keyboard.press('Control+Alt+Shift+ArrowRight');
  await expect(playgroundWindow).toHaveAttribute('data-workspace','2');
  await expect(playgroundWindow).toBeFocused();
  await expect(playgroundWindow.locator('[data-metric="path"]')).toHaveText('13');
  await page.keyboard.press('Control+Alt+Shift+ArrowLeft');
  await expect(playgroundWindow).toHaveAttribute('data-workspace','1');
  // Probe a real pointer gesture before the link-only route replaces the desktop.
  const floating=await playgroundWindow.boundingBox();
  assert.ok(floating,'Playground window has no geometry before drag');
  const dragX=floating.x+90,dragY=floating.y+18;
  await page.mouse.move(dragX,dragY);
  await page.mouse.down();
  await page.mouse.move(dragX+55,dragY+35,{steps:8});
  await page.mouse.up();
  await expect.poll(async()=>Math.round((await playgroundWindow.boundingBox()).x)).toBe(Math.round(floating.x+55));
  await expect(page.locator('body')).not.toHaveClass(/dragging/);
  await page.keyboard.press('Control+Alt+o');
  await overview.getByRole('button',{name:'Workspace names'}).click();
  const workspaceName=overview.getByRole('textbox',{name:'Workspace 1'});
  await expect(workspaceName).toBeFocused();
  await workspaceName.fill('Build bench');
  await workspaceName.press('Enter');
  await expect(overview.getByRole('button',{name:/^Build bench/})).toBeVisible();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Activities',exact:true}).click();
  await expect(overview.getByRole('button',{name:/^Build bench/})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
  await page.getByRole('checkbox',{name:'Remember window layout'}).check();
  // The global shortcut intentionally ignores events from form controls.
  await page.getByRole('button',{name:'Activities',exact:true}).click();
  await overview.getByRole('button',{name:'Move a window'}).click();
  const moveSource=overview.getByRole('combobox',{name:'Window',exact:true});
  await expect(moveSource).toBeFocused();
  await moveSource.selectOption('playground');
  await overview.getByRole('combobox',{name:'Destination workspace'}).selectOption('2');
  await overview.getByRole('button',{name:'Move',exact:true}).click();
  await expect(overview.getByRole('status')).toHaveText('Moved Playground to Workspace 3.');
  await expect(overview.getByRole('button',{name:/^Build bench/})).toHaveAttribute('aria-pressed','true');
  await expect(playgroundWindow).toHaveAttribute('data-workspace','3');
  await page.keyboard.press('Escape');
  const sessionURL=new URL(root);sessionURL.searchParams.set('open','notebook');sessionURL.searchParams.set('note','physics');sessionURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(sessionURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const sessionNote=page.locator('#window-notebook');
  await expect(sessionNote.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
  await expect(playgroundWindow).toHaveAttribute('data-workspace','3');
  await expect(playgroundWindow).toBeHidden();
  const includesPlaygroundChunk=()=>performance.getEntriesByType('resource').some(entry=>/\/Playground-[^/]+\.js(?:[?#]|$)/.test(entry.name));
  assert.equal(await page.evaluate(includesPlaygroundChunk),false,'hidden restored Playground must not import at startup');

  sessionURL.searchParams.delete('open');sessionURL.searchParams.delete('note');
  assert.ok((await page.goto(sessionURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  await expect(sessionNote.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
  await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
  await page.getByRole('checkbox',{name:'Remember window layout'}).uncheck();
  assert.equal(await page.evaluate(()=>localStorage.getItem('lab-os-layout-v1')),null);
  const quick=page.getByRole('button',{name:'Quick settings',exact:true});
  const quickWorkspaces=page.locator('#quick-settings').getByRole('group',{name:'Workspaces'});
  await quick.click();
  await quickWorkspaces.getByRole('button',{name:'Workspace 2',exact:true}).click();
  await expect(quick).toBeFocused();
  await quick.click();
  await expect(quickWorkspaces.getByRole('button',{name:'Workspace 2',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.locator('#quick-settings').getByRole('button',{name:'Yaru Dark',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(quick).toBeFocused();
  await quick.click();
  await quickWorkspaces.getByRole('button',{name:'Workspace 1 · Build bench',exact:true}).click();
  await expect(page.locator('#window-settings')).toBeFocused();
  await quick.click();
  await quickWorkspaces.getByRole('button',{name:'Workspace 3',exact:true}).click();
  await expect(playgroundWindow.getByRole('heading',{name:/A\* path planning/})).toBeVisible();
  assert.equal(await page.evaluate(includesPlaygroundChunk),true,'Playground must load when its workspace becomes visible');
  await page.keyboard.press('Control+Alt+ArrowLeft');
  await expect(page.getByRole('button',{name:'Activities',exact:true})).toBeFocused();
  await page.keyboard.press('Control+Alt+ArrowRight');
  await expect(playgroundWindow).toBeFocused();


  if(linkOnlyRelease)await verifyLinkOnlyPhysVis(page);
  assert.deepEqual(errors,[]);
 }finally{await desktop.close()}
 const mobile=await browser.newContext({locale:'en-US',viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await mobile.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=new URL(root);url.searchParams.set('open','physvis');url.searchParams.set('revision',commit);
  assert.ok((await page.goto(url.href,{waitUntil:'domcontentloaded'}))?.ok());
  await expect(page.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/',{timeout:20000});
  await expect(page.locator('.os')).toHaveClass(/mobile/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
  if(atLeast('1.4.0')){
   const filesURL=new URL(root);filesURL.searchParams.set('open','files');filesURL.searchParams.set('path','/etc/passwd');filesURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(filesURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   await expect(page.locator('#window-files .files-location code')).toHaveText('/');
   await expect(page.locator('#window-files .file-item')).toHaveCount(7);
  }
  if(atLeast('1.5.0')){
   const assistantURL=new URL(root);assistantURL.searchParams.set('open','assistant');assistantURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(assistantURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const assistant=page.locator('#window-assistant');await expect(assistant.getByRole('heading',{name:'Lab Assistant'})).toBeVisible();
   await assistant.getByRole('button',{name:'Find notes: SimulationResult',exact:true}).click();await expect(assistant.locator('[data-resource-id="note:physics"]')).toBeVisible();
   await expect(page.locator('iframe')).toHaveCount(0);
  }
  const drivingURL=new URL(root);drivingURL.searchParams.set('open','perception');drivingURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(drivingURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const driving=page.locator('#window-perception');
  const flow=driving.locator('#perception-pipeline');
  await expect(flow.getByRole('heading',{level:2})).toBeVisible({timeout:20000});
  const scenario=flow.locator('[data-pipeline-mode]'),jump=flow.locator('[data-pipeline-jump]');
  await scenario.selectOption('replace');
  await jump.selectOption('5');
  for(let i=0;i<3;i++)await flow.getByRole('button',{name:'Advance one step'}).click();
  await expect(flow.locator('[data-pipeline-receipts]')).toHaveText('Blocked: different route version');
  await jump.selectOption('7');
  await expect(flow.locator('[data-pipeline-receipts]')).toContainText('Blocked: different route version');
  await expect(flow.locator('[data-pipeline-receipts]')).toHaveAttribute('data-pipeline-receipts','0');
  await scenario.selectOption('restart');
  await jump.selectOption('7');
  for(let i=0;i<6;i++)await flow.getByRole('button',{name:'Advance one step'}).click();
  await expect(flow.locator('[data-pipeline-receipts]')).toHaveAttribute('data-pipeline-duplicate','true');
  await expect(flow.locator('[data-pipeline-consumed]')).toHaveAttribute('data-pipeline-consumed','1');
  await flow.getByText('F001 stage record',{exact:true}).click();
  await expect(flow.locator('[data-record-stage="6"]')).toContainText('Receiver arrivals: 1');
  await expect(flow.locator('[data-record-stage="7"]')).toContainText('Receiver arrivals: 2');
  await flow.getByRole('button',{name:'Back',exact:true}).click();
  await expect(flow.locator('[data-pipeline-event]')).toHaveText('Duplicate receipt suppressed');
  await expect(flow).toHaveAttribute('data-pipeline-playing','false');
  assert.ok(await driving.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)<=1);
  const deep=new URL(drivingURL);
  deep.searchParams.set('lesson','pipeline');deep.searchParams.set('step','6');deep.searchParams.set('scenario','replace');
  assert.ok((await page.goto(deep.href,{waitUntil:'domcontentloaded'}))?.ok());
  await expect(flow).toHaveAttribute('data-pipeline-playing','false');
  await expect(flow.locator('[data-pipeline-event]')).toContainText('Blocked: different route version');
  await expect(flow.locator('[data-pipeline-now]')).toBeInViewport({ratio:.98});
  await flow.getByText('Share this replay stage',{exact:true}).click();
  const share=new URL(root);share.search='?open=perception&lesson=pipeline&step=6&scenario=replace';
  await expect(flow.getByRole('textbox',{name:'Replay link'})).toHaveValue(share.href);
  await expect(flow.getByText('Opens this stage paused, with default inputs and no extra injected fault.')).toBeVisible();
  await flow.getByText('F001 stage record',{exact:true}).click();
  const downloadEvent=page.waitForEvent('download');
  await flow.getByRole('button',{name:'Download stage record CSV'}).click();
  assert.equal((await downloadEvent).suggestedFilename(),'f001-synthetic-stage-record.csv');
  const pidURL=new URL(root);pidURL.searchParams.set('open','playground');pidURL.searchParams.set('experiment','pid');pidURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(pidURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const playground=page.locator('#window-playground');
  await expect(playground.getByRole('heading',{name:'PID control'})).toBeVisible({timeout:20000});
  const prior=await playground.locator('[data-metric="mae"]').textContent();
  assert.ok(prior,'PID metric missing');
  await playground.getByRole('slider',{name:'KP'}).fill('0');
  await expect(playground.locator('[data-metric="mae"]')).not.toHaveText(prior);
  await playground.getByRole('button',{name:'Reset experiment'}).click();
  await expect(playground.locator('[data-metric="mae"]')).toHaveText(prior);
  const labURL=new URL(root);labURL.searchParams.set('open','engineeringlab');labURL.searchParams.set('revision',commit);
  assert.ok((await page.goto(labURL.href,{waitUntil:'domcontentloaded'}))?.ok());
  const lab=page.locator('#window-engineeringlab');
  await expect(lab.getByRole('heading',{name:'Engineering Lab'})).toBeVisible({timeout:20000});
  await expect(lab.locator('.lab-table-scroll')).toBeVisible();
  await lab.locator('[aria-labelledby="lab-benchmark-heading"]').getByRole('button',{name:'Knowledge Graph'}).click();
  await expect(page.locator('#window-graph .graph-inspector h3').first()).toHaveText('Trackdrive benchmark records');
  await expect(page).toHaveURL(/node=resource%3Atrackdrive-benchmarks/);
  await expect(lab).toBeHidden();
  await expect(page.locator('iframe')).toHaveCount(0);
  assert.deepEqual(errors,[]);
 }finally{await mobile.close()}
 await verifyManifest();
 console.log('Verified '+label+' Chromium desktop and mobile direct link for '+version+' / '+commit);
}finally{await browser.close()}
