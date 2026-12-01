// Run against the actual public Pages deployment, not a local preview.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,expect} from '@playwright/test';
const root='https://zhangjszs.github.io/kerwin-lab-os/';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const commit=process.env.GITHUB_SHA;
assert.match(commit??'',/^[a-f0-9]{40}$/);
async function verifyManifest(){
 const url=new URL('release.json',root);url.searchParams.set('revision',commit);
 const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 assert.ok(response.ok,'Public release manifest unavailable');
 const manifest=await response.json();assert.equal(manifest.version,version);assert.equal(manifest.commit,commit);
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
  if(['1.1.1','1.2.0','1.3.0','1.4.0','1.5.0'].includes(version)){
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
  if(['1.2.0','1.3.0','1.4.0','1.5.0'].includes(version)){
   const graphURL=new URL(root);graphURL.searchParams.set('open','graph');graphURL.searchParams.set('node','project:physvis');graphURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(graphURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const graph=page.locator('#window-graph');await expect(graph.getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible({timeout:20000});
   await graph.getByRole('button',{name:'Open in OS'}).click();await expect(page.locator('#window-explorer .project-preview')).toBeVisible();await expect(page).toHaveURL(/project=physvis/);
   const noteURL=new URL(root);noteURL.searchParams.set('open','notebook');noteURL.searchParams.set('note','physics');noteURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(noteURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   await expect(page.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
  }
  if(['1.3.0','1.4.0','1.5.0'].includes(version)){
   const missionURL=new URL(root);missionURL.searchParams.set('open','mission');missionURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(missionURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const mission=page.locator('#window-mission');await expect(mission.getByRole('heading',{name:'Mission Control'})).toBeVisible({timeout:20000});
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
  if(['1.4.0','1.5.0'].includes(version)){
   const filesURL=new URL(root);filesURL.searchParams.set('open','files');filesURL.searchParams.set('path','/notes/physics.mdx');filesURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(filesURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const files=page.locator('#window-files');await expect(files.locator('.files-preview pre')).toContainText('# Physics engine & visualization',{timeout:20000});
   await files.getByRole('button',{name:'List view'}).click();await expect(files.locator('.files-items')).toHaveClass(/list/);
   await files.getByRole('button',{name:'Up',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/');
   await files.getByRole('button',{name:'Back',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/notes');
  }
  if(version==='1.5.0'){
   const assistantURL=new URL(root);assistantURL.searchParams.set('open','assistant');assistantURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(assistantURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const assistant=page.locator('#window-assistant');await expect(assistant.getByRole('heading',{name:'Lab Assistant'})).toBeVisible({timeout:20000});
   await assistant.getByRole('button',{name:'Recommend projects: LiDAR',exact:true}).click();
   const project=assistant.locator('[data-resource-id="project:ros2"]');await expect(project).toBeVisible();await expect(project.getByRole('link',{name:/Source/}).first()).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
   const input=assistant.getByRole('textbox',{name:'Ask Lab Assistant'});await input.fill('Open: /etc/passwd');await input.press('Enter');await expect(assistant.locator('.assistant-result')).toHaveCount(0);
   await input.fill('Open: /notes/physics.mdx');await input.press('Enter');await assistant.locator('[data-resource-id="file:/notes/physics.mdx"]').getByRole('button',{name:'Open in OS'}).click();await expect(page.locator('#window-files .files-preview pre')).toContainText('# Physics engine & visualization');
  }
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
  if(['1.4.0','1.5.0'].includes(version)){
   const filesURL=new URL(root);filesURL.searchParams.set('open','files');filesURL.searchParams.set('path','/etc/passwd');filesURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(filesURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   await expect(page.locator('#window-files .files-location code')).toHaveText('/');
   await expect(page.locator('#window-files .file-item')).toHaveCount(6);
  }
  if(version==='1.5.0'){
   const assistantURL=new URL(root);assistantURL.searchParams.set('open','assistant');assistantURL.searchParams.set('revision',commit);
   assert.ok((await page.goto(assistantURL.href,{waitUntil:'domcontentloaded'}))?.ok());
   const assistant=page.locator('#window-assistant');await expect(assistant.getByRole('heading',{name:'Lab Assistant'})).toBeVisible();
   await assistant.getByRole('button',{name:'Find notes: SimulationResult',exact:true}).click();await expect(assistant.locator('[data-resource-id="note:physics"]')).toBeVisible();
   await expect(page.locator('iframe')).toHaveCount(0);
  }
  assert.deepEqual(errors,[]);
 }finally{await mobile.close()}
 await verifyManifest();
 console.log('Verified real production Chromium desktop and mobile direct link for '+version+' / '+commit);
}finally{await browser.close()}
