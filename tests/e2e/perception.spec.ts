import {expect,test} from '@playwright/test';

test.use({launchOptions:{args:['--enable-unsafe-swiftshader']}});

test('driving scene is lazy, supports the original modes and cleans up on close',async({page})=>{
 const chunks:string[]=[];const errors:string[]=[];
 page.on('request',request=>{if(/\/(?:PerceptionLab|perception-scene|three\.module)-[^/]+\.js/.test(request.url()))chunks.push(request.url())});
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 expect(chunks).toEqual([]);
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 const scene=app.locator('[data-perception-scene]');
 await expect(app.getByRole('heading',{name:'Driving Perception'})).toBeVisible();
 await expect(scene).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(scene.locator('[data-fsac-total]')).toHaveText(/^[1-9]\d*$/);
 await expect(scene.locator('[data-fsac-visible]')).toHaveText(/^\d+$/);
 await app.getByRole('combobox',{name:'Select course'}).selectOption('skidpad');
 await scene.getByRole('button',{name:'Raw returns',exact:true}).click();
 await expect(scene.getByRole('button',{name:'Raw returns',exact:true})).toHaveAttribute('aria-pressed','true');
 await app.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(scene).toHaveAttribute('data-mode','planning');
 await app.getByRole('button',{name:'Pause 3D simulation'}).click();
 await expect(app.getByRole('button',{name:'Resume 3D simulation'})).toBeVisible();
 await app.getByRole('button',{name:'Minimize Driving Perception'}).click();
 await expect(scene).toHaveAttribute('data-visible','false');
 await page.getByRole('button',{name:/Driving Perception/}).first().click();
 await expect(scene).toHaveAttribute('data-visible','true');
 await app.getByRole('button',{name:'Close Driving Perception'}).click();
 await expect(app).toHaveCount(0);
 expect(chunks.some(url=>url.includes('/three.module-'))).toBe(true);
 expect(errors).toEqual([]);
});

test('mobile without WebGL falls back to the programmatic static track',async({page})=>{
 await page.setViewportSize({width:320,height:640});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
   if(kind.startsWith('webgl'))return null;
   return Reflect.apply(original,this,[kind,...args]);
  } as typeof original;
 });
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 await expect(app.getByRole('img',{name:'Procedural track overview'})).toBeVisible();
 await expect(app.locator('[data-scene-status]')).toContainText('WebGL is unavailable');
 await expect(app.locator('[data-scene-scan]')).toBeHidden();
 await expect(app.locator('iframe')).toHaveCount(0);
 expect(await app.evaluate(e=>e.scrollWidth)).toBeLessThanOrEqual(321);
});

test('new visitor follows Workbench to the driving demo and ROS 2 evidence on a narrow screen',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.emulateMedia({reducedMotion:'reduce'});
 const snapshots:string[]=[];
 page.on('request',r=>{if(r.url().endsWith('/github-snapshot.json'))snapshots.push(r.url())});
 await page.goto('/');
 const workbench=page.locator('#window-workbench');
 const start=workbench.locator('.workbench-quick-links').getByRole('button',{name:'Try the driving demo',exact:true});
 await expect(workbench.locator('.hero-actions').getByRole('button',{name:'Open Engineering Lab',exact:true})).toBeInViewport();
 await start.scrollIntoViewIfNeeded();
 await expect(start).toBeInViewport();
 await start.click();
 await expect(page).toHaveURL(/open=perception/);
 const app=page.locator('#window-perception');
 const scene=app.locator('[data-perception-scene]');
 await expect(scene).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(app.getByText('Start with raw returns and cone clusters.',{exact:true})).toBeVisible();
 await expect(app.getByRole('button',{name:'Resume 3D simulation'})).toBeInViewport();
 await expect(app.getByRole('button',{name:'Planning',exact:true})).toBeHidden();
 await scene.getByRole('button',{name:'Raw returns',exact:true}).click();
 await expect(scene.getByRole('button',{name:'Raw returns',exact:true})).toHaveAttribute('aria-pressed','true');
 await scene.getByRole('button',{name:'Cone clusters',exact:true}).click();
 await expect(scene.getByRole('button',{name:'Cone clusters',exact:true})).toHaveAttribute('aria-pressed','true');
 await app.getByText('More controls',{exact:true}).click();
 await app.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(scene).toHaveAttribute('data-mode','planning');
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 await app.getByRole('button',{name:'View ROS 2 project'}).click();
 const project=page.locator('#window-ros2');
 await expect(project.getByText('My contribution',{exact:true})).toBeVisible();
 await expect(project.getByText(/They do not validate the real car/)).toBeVisible();
 await expect(project.getByRole('link',{name:'Read project introduction'})).toHaveAttribute('href','https://zhangjszs.github.io/projects/ros2-lts-final/');
 await expect(project.getByRole('link',{name:'View GitHub source'})).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
 await expect(project.locator('.preview-activity')).not.toHaveAttribute('open','');
 expect(snapshots).toEqual([]);
 await project.getByRole('button',{name:'Try the driving demo',exact:true}).click();
 await expect(scene).toBeVisible();
 await expect(scene).toHaveAttribute('data-mode','planning');
});

test('paired road and point cloud use the same observation and resize without a blank column',async({page})=>{
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 const scene=app.locator('[data-perception-scene]');
 const scan=app.locator('[data-scene-scan]');
 const road=app.locator('.scene-viewport');
 await expect(scene).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(scan).toHaveAttribute('data-scan-samples',/^[1-9]\d{2,}$/);
 await expect(app.getByRole('img',{name:/Vehicle-frame point cloud/})).toBeVisible();
 expect((await scan.boundingBox())!.x).toBeGreaterThanOrEqual((await road.boundingBox())!.x+(await road.boundingBox())!.width-1);
 await app.getByRole('button',{name:'Pause 3D simulation'}).click();
 const serial=await scan.getAttribute('data-scan-frame');
 await page.waitForTimeout(275);
 await expect(scan).toHaveAttribute('data-scan-frame',serial!);
 const initial=await scan.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
 await app.getByRole('combobox',{name:'Select course'}).selectOption('skidpad');
 expect(await scan.getAttribute('data-scan-frame')).not.toBe(serial);
 expect(await scan.evaluate(el=>(el as HTMLCanvasElement).toDataURL())).not.toBe(initial);
 await app.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(scene).toHaveAttribute('data-mode','planning');
 await expect(scan).toBeVisible();
 await app.getByRole('button',{name:'Orbit',exact:true}).click();
 await expect(scan).toBeHidden();
 expect(Math.abs((await scene.boundingBox())!.width-(await road.boundingBox())!.width)).toBeLessThanOrEqual(1);
 await app.getByRole('button',{name:'Perception',exact:true}).click();
 await expect(scan).toBeVisible();
 await page.setViewportSize({width:320,height:690});
 expect((await scan.boundingBox())!.y).toBeGreaterThan((await road.boundingBox())!.y);
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('paused driving comparison holds one observation across views and advances exactly one frame',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?open=perception');
 const root=page.locator('[data-perception-scene]');
 await expect(root).toHaveAttribute('data-state','ready',{timeout:20000});
 const clock=root.getByLabel('Observation time');
 const step=root.getByRole('button',{name:'Next observation frame'});
 await expect(clock).toHaveText('0.000 s');
 await step.click();
 await expect(clock).toHaveText('0.125 s');
 await root.getByRole('button',{name:'Raw returns',exact:true}).click();
 await expect(clock).toHaveText('0.125 s');
 await root.getByRole('button',{name:'Cone clusters',exact:true}).click();
 await expect(clock).toHaveText('0.125 s');
 await root.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(clock).toHaveText('0.125 s');
 await step.click();
 await expect(clock).toHaveText('0.250 s');
 await root.getByRole('button',{name:'Orbit',exact:true}).click();
 await expect(step).toBeDisabled();
 await expect(clock).toHaveText('—');
});

test('the point-cloud walkthrough keeps coordinates, selection and evidence without WebGL',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.addInitScript(()=>{
  localStorage.setItem('lab-os-language','zh-CN');
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
   if(kind.startsWith('webgl'))return null;
   return Reflect.apply(original,this,[kind,...args]);
  } as typeof original;
 });
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 const lesson=app.locator('.cloud-lesson:has([data-cloud-frame])');
 const launch=app.getByRole('button',{name:'点云处理导览'});
 await launch.focus();
 await launch.press('Enter');
 await expect(lesson.getByRole('heading',{name:'点云处理导览'})).toBeFocused();
 const frame=lesson.locator('[data-cloud-frame]');
 const point=frame.locator('[data-cloud-point="0"]');
 const coords=await point.evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')]);
 await expect(frame).toHaveAttribute('data-cloud-frame','synthetic-01');
 await lesson.locator('[data-cloud-stage="1"]').click();
 expect(await frame.locator('[data-cloud-rejected]').count()).toBeGreaterThan(0);
 await lesson.locator('[data-cloud-stage="2"]').click();
 const first=frame.locator('[data-cloud-marker="1"] circle').first();
 await first.click();
 await expect(lesson.getByRole('button',{name:'候选 1',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(frame.locator('[data-cloud-selected]')).toHaveCount(3);
 await lesson.locator('[data-cloud-stage="0"]').click();
 await expect(frame.locator('[data-cloud-selected]')).toHaveCount(3);
 expect(await point.evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')])).toEqual(coords);
 await lesson.locator('summary').click();
 await lesson.getByRole('button',{name:'分格 + 并查集',exact:true}).click();
 await lesson.getByRole('button',{name:'下一步',exact:true}).click();
 await expect(lesson.getByText('A–B、B–C 符合距离条件。A–C 超过半径。')).toBeVisible();
 await lesson.getByRole('button',{name:'下一步',exact:true}).click();
 await expect(lesson.locator('[data-cloud-match]')).toBeVisible();
 await expect(lesson.getByText('7.40 → 0.80 ms')).toBeVisible();
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('F001 pose timeline distinguishes arrival, device time and freshness at 320px',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception'), lesson=app.locator('.pose-lesson');
 const wait=lesson.getByRole('slider',{name:'Wait budget'});
 await expect(lesson.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','B');
 await expect(lesson.locator('[data-pose-immediate]')).toHaveAttribute('data-pose-immediate','A');
 await expect(lesson.locator('[data-pose-row="D"]')).toHaveAttribute('data-pose-state','future');
 await wait.fill('0');
 await expect(lesson.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','A');
 await lesson.getByRole('slider',{name:'Maximum pose age'}).fill('5');
 await expect(lesson.locator('[data-pose-selected]')).toHaveText('No eligible pose');
 await wait.fill('18');
 await expect(lesson.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','C');
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('lesson replay animates, pauses, steps and finishes on the original F001 data',async({page})=>{
 // The sweep exists only during the first third of playback. Software WebGL
 // can take longer than that between observing it and clicking Pause.
 const start=Date.now();
 await page.clock.install({time:start});
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception'),cloud=app.locator('.cloud-lesson:has([data-cloud-frame])'),pose=app.locator('.pose-lesson');
 await expect(cloud).toBeVisible();
 await page.clock.pauseAt(start+60_000);
 await cloud.getByRole('button',{name:'Play walkthrough'}).click();
 await page.clock.fastForward(240);
 await expect(cloud.locator('[data-cloud-sweep]')).toHaveCount(1);
 const initial=await cloud.locator('[data-cloud-sweep]').getAttribute('d');
 await page.clock.fastForward(240);
 await expect(cloud.locator('[data-cloud-sweep]')).not.toHaveAttribute('d',initial!);
 await cloud.getByRole('button',{name:'Pause',exact:true}).click();
 const sweep=await cloud.locator('[data-cloud-sweep]').getAttribute('d');
 await page.clock.fastForward(220);
 await expect(cloud.locator('[data-cloud-sweep]')).toHaveAttribute('d',sweep!);
 await cloud.getByRole('button',{name:'Advance one step'}).click();
 await expect(cloud.locator('[data-cloud-stage="1"]')).toHaveAttribute('aria-pressed','true');
 await expect(cloud.locator('[data-cloud-rejected]').first()).toBeVisible();
 await cloud.getByRole('button',{name:'Play walkthrough'}).click();
 await page.clock.fastForward(2800);
 await expect(cloud.locator('[data-cloud-stage="2"]')).toHaveAttribute('aria-pressed','true');
 await expect(cloud.locator('progress')).toHaveAttribute('value','1');
 await expect(cloud.locator('[data-cloud-frame]')).toHaveAttribute('data-cloud-frame','synthetic-01');
 await pose.getByRole('button',{name:'Play walkthrough'}).click();
 await expect(pose.locator('[data-pose-cursor]')).toHaveCount(1);
 const before=await pose.locator('[data-pose-cursor]').getAttribute('d');
 await page.clock.fastForward(240);
 await expect(pose.locator('[data-pose-cursor]')).not.toHaveAttribute('d',before!);
 await pose.getByRole('button',{name:'Pause',exact:true}).click();
 const paused=await pose.locator('[data-pose-cursor]').getAttribute('d');
 await page.clock.fastForward(220);
 await expect(pose.locator('[data-pose-cursor]')).toHaveAttribute('d',paused!);
 await pose.getByRole('button',{name:'Play walkthrough'}).click();
 await page.clock.fastForward(4000);
 await expect(pose.locator('[data-pose-cursor]')).toHaveCount(0,{timeout:6000});
 await expect(pose.locator('[data-pose-selected]')).toHaveAttribute('data-pose-selected','B');
 await expect(pose.locator('[data-pose-row="D"]')).toHaveAttribute('data-pose-state','future');
});

test('reduced motion preserves steps without the moving cloud sweep',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?open=perception');
 const lesson=page.locator('#window-perception .cloud-lesson:has([data-cloud-frame])');
 await lesson.getByRole('button',{name:'Play walkthrough'}).click();
 await expect(lesson.locator('[data-cloud-stage="1"]')).toHaveAttribute('aria-pressed','true');
 await expect(lesson.locator('[data-cloud-sweep]')).toHaveCount(0);
 await lesson.getByRole('button',{name:'Pause',exact:true}).click();
 await lesson.getByRole('button',{name:'Advance one step'}).click();
 await expect(lesson.locator('[data-cloud-stage="2"]')).toHaveAttribute('aria-pressed','true');
});

test('F001 clearance playback distinguishes the rejected line, alternate route and stricter threshold',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception'),lesson=app.locator('.path-lesson');
 const verdict=lesson.locator('[data-path-verdict]');
 await expect(verdict).toHaveAttribute('data-path-verdict','reject');
 await expect(lesson.getByText('#1 · 0.24 m')).toBeVisible();
 await lesson.getByRole('button',{name:'Offset candidate'}).click();
 await expect(verdict).toHaveAttribute('data-path-verdict','pass');
 await lesson.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(verdict).toHaveAttribute('data-path-verdict','pending');
 await lesson.getByRole('button',{name:'Advance one step'}).click();
 await expect(lesson.locator('[data-path-state="pending"]')).toHaveCount(3);
 await lesson.getByRole('button',{name:'Play walkthrough'}).click();
 await expect(verdict).toHaveAttribute('data-path-verdict','pass',{timeout:6000});
 await lesson.getByRole('slider',{name:'Minimum centreline clearance'}).fill('1');
 await expect(verdict).toHaveAttribute('data-path-verdict','reject');
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('F001 handoff replay distinguishes a stale approval, a stable route and revocation',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception'), lesson=app.locator('.handoff-lesson');
 const verdict=lesson.locator('[data-handoff-guarded]');
 const step=lesson.getByRole('button',{name:'Advance one step'});
 await expect(lesson.locator('[data-handoff-route]')).toHaveText('V17');
 await step.click();
 await step.click();
 await expect(lesson.locator('[data-handoff-route]')).toHaveText('V18');
 await expect(lesson.locator('[data-handoff-proof]')).toHaveText('—');
 await step.click();
 await expect(lesson.locator('[data-handoff-proof]')).toHaveText('V17 · PASS');
 await step.click();
 await expect(verdict).toHaveAttribute('data-handoff-guarded','mismatch');
 await expect(lesson.locator('[data-handoff-boolean]')).toHaveText('Incorrectly allowed');
 await lesson.getByRole('button',{name:'Keep the same route'}).click();
 for(let i=0;i<4;i++)await step.click();
 await expect(verdict).toHaveAttribute('data-handoff-guarded','pass');
 await lesson.getByRole('button',{name:'Revoke eligibility'}).click();
 await lesson.getByRole('button',{name:'Play walkthrough'}).click();
 await expect(verdict).toHaveAttribute('data-handoff-guarded','revoked',{timeout:6500});
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('latency playback demonstrates both unchanged delivery and catching an earlier tick',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception'), lesson=app.locator('.latency-lesson');
 await expect(lesson.locator('[data-latency-mode]')).toHaveAttribute('data-latency-mode','same');
 await expect(lesson.locator('[data-latency-elapsed]')).toHaveText(['20 ms','20 ms']);
 await lesson.getByRole('slider',{name:'Input arrival within the cycle'}).fill('10');
 await expect(lesson.locator('[data-latency-mode]')).toHaveAttribute('data-latency-mode','earlier');
 await expect(lesson.locator('[data-latency-publish]')).toHaveText(['40 ms','20 ms']);
 await expect(lesson.locator('[data-latency-elapsed]')).toHaveText(['32 ms','12 ms']);
 await lesson.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(lesson.locator('[data-latency-bar="0-0"]')).toHaveAttribute('width','0');
 await lesson.getByRole('button',{name:'Play walkthrough'}).click();
 await expect(lesson.locator('[data-latency-bar="0-0"]')).not.toHaveAttribute('width','0');
 await expect(lesson.locator('[data-latency-cursor]')).toHaveCount(0,{timeout:6500});
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

const pipelineCases=[
 {width:320,height:640,mode:'replace',expected:'Blocked: different route version',reducedMotion:'no-preference'},
 {width:390,height:844,mode:'restart',expected:'Duplicate receipt suppressed',reducedMotion:'no-preference'},
 {width:1366,height:768,mode:'revoke',expected:'Blocked: eligibility revoked',reducedMotion:'reduce'},
 {width:1440,height:900,mode:'stable',expected:'Acknowledgement received',reducedMotion:'no-preference'},
] as const;

for(const {width,height,mode,expected,reducedMotion} of pipelineCases){
 test(`F001 ${mode}: live events remain visible at ${width}×${height} (${reducedMotion})`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.emulateMedia({reducedMotion});
  await page.clock.install();
  await page.goto('/?open=perception');
  const app=page.locator('#window-perception'),flow=app.locator('#perception-pipeline');
  const status=flow.locator('[data-pipeline-event]'),jump=flow.locator('[data-pipeline-jump]');
  const play=flow.locator('[data-lesson-play]');
  await app.getByRole('button',{name:'One frame through the full pipeline',exact:true}).click();
  await expect(flow.getByRole('heading',{level:2})).toBeFocused();
  await flow.locator('[data-pipeline-mode]').selectOption(mode);
  await play.click();
  await page.clock.fastForward(700);
  await expect(flow).toHaveAttribute('data-pipeline-playing','true');
  await expect(flow.locator('[data-pipeline-sweep]')).toHaveCount(reducedMotion==='reduce'?0:1);
  await play.click();
  const value=await flow.locator('progress').getAttribute('value');
  await page.clock.fastForward(1000);
  await expect(flow.locator('progress')).toHaveAttribute('value',value!);
  await play.click();
  await page.clock.fastForward(480);
  await expect(flow).toHaveAttribute('data-pipeline-playing','true');
  if(reducedMotion==='no-preference')await expect.poll(async()=>Number(await flow.locator('progress').getAttribute('value'))).toBeGreaterThan(Number(value));
  await play.click();
  await flow.getByRole('button',{name:'Advance one step'}).click();
  await expect(flow).toHaveAttribute('data-pipeline-stage','filter');
  await flow.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(flow).toHaveAttribute('data-pipeline-stage','scan');
  await jump.selectOption('5');
  await expect(flow).toHaveAttribute('data-pipeline-stage','handoff');
  await play.click();
  await page.clock.fastForward(640);
  if(mode==='replace')await expect(status).toContainText('Active route replaced');
  if(mode==='revoke')await expect(status).toContainText('Commit eligibility revoked');
  await page.clock.fastForward(1300);
  if(mode==='replace'||mode==='revoke'){
   await expect(status).toContainText(expected);
   await page.clock.fastForward(1400);
   await expect(status).toContainText('Not published');
   await expect(status).toHaveAttribute('data-pipeline-receipts','0');
  }else{
   await page.clock.fastForward(1700);
   await expect(status).toContainText('Published; waiting for receipt');
   await expect(status).toHaveAttribute('data-pipeline-receipts','0');
   await page.clock.fastForward(mode==='restart'?2400:3500);
   await expect(status).toContainText(expected);
   await expect(status).toHaveAttribute('data-pipeline-consumed','1');
  }
  // Playwright isVisible can be true below a nested scroller. Test viewport intersection too.
  await expect(status).toBeInViewport({ratio:.9});
  expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await page.clock.fastForward(2000);
  await expect(flow).toHaveAttribute('data-pipeline-playing','false');
  if(mode==='restart'){
   await expect(status).toHaveAttribute('data-pipeline-duplicate','true');
   await expect(status).toContainText('Acknowledgement received');
  }
 });
}

test('F001 parameter changes recompute failure paths and the ledger stays causal',async({page})=>{
 await page.goto('/?open=perception');
 const flow=page.locator('#perception-pipeline'),jump=flow.locator('[data-pipeline-jump]');
 await flow.getByText('Parameters and fault injection',{exact:true}).click();
 await flow.getByRole('slider',{name:'Wait budget'}).fill('0');
 await flow.getByRole('slider',{name:'Maximum pose age'}).fill('5');
 await jump.selectOption('3');
 await expect(flow.locator('[data-pipeline-event]')).toHaveText('No eligible pose');
 await expect(flow.locator('[data-pipeline-pose="D"]')).toHaveAttribute('data-state','future');
 await jump.selectOption('6');
 await expect(flow.locator('[data-pipeline-event]')).toContainText('No eligible pose');
 await flow.getByRole('button',{name:'Reset parameters'}).click();
 await flow.getByRole('slider',{name:'Minimum centreline clearance'}).fill('1');
 await jump.selectOption('4');
 await expect(flow.locator('[data-pipeline-clearance]')).toHaveCount(2);
 await jump.selectOption('6');
 await expect(flow.locator('[data-pipeline-event]')).toContainText('Below the clearance limit');
 await flow.getByText('F001 stage record',{exact:true}).click();
 await expect(flow.locator('.pipeline-failure')).toContainText('Below the clearance limit');
 await expect(flow.locator('[data-record-stage="7"] span')).toHaveText('Pending');
});

for(const [width,height] of [[320,640],[390,844]] as const){
 test(`LAB-01/02 compact playback and keyboard reach at ${width}×${height}`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto('/?open=perception');
  const app=page.locator('#window-perception'),flow=app.locator('#perception-pipeline');
  await app.getByRole('button',{name:'One frame through the full pipeline',exact:true}).click();
  const stage=flow.locator('[data-pipeline-jump]'),status=flow.locator('[data-pipeline-now]'),play=flow.locator('[data-lesson-play]');
  const within=async()=>{
   for(const element of [play,status]){
    await expect(element).toBeInViewport({ratio:.98});
    expect(await element.evaluate(e=>{
     const b=e.getBoundingClientRect(),c=e.closest('.window-content')!.getBoundingClientRect(),dock=document.querySelector('.dock')?.getBoundingClientRect();
     return b.top>=c.top&&b.bottom<=c.bottom&&b.top>=0&&b.bottom<=innerHeight&&(!dock||dock.height===0||dock.top>=b.bottom);
    })).toBe(true);
   }
  };
  await flow.locator('[data-pipeline-mode]').selectOption('replace');
  for(const [step,value] of [['3','INS B'],['4','0.82 m'],['5','different route version'],['7','different route version']]){
   await stage.selectOption(step);
   if(step==='5')await flow.getByRole('button',{name:'Show final ruling'}).click();
   await expect(status).toContainText(value);
   await within();
  }
  await stage.focus();
  await expect(stage).toBeFocused();
  await expect(stage).toBeInViewport();
 });
}

for(const reducedMotion of ['reduce','no-preference'] as const){
 test(`LAB-03/04 delivery boundary and 100% completion with motion=${reducedMotion}`,async({page})=>{
  await page.emulateMedia({reducedMotion});
  await page.clock.install();
  await page.goto('/?open=perception');
  const flow=page.locator('#perception-pipeline'),jump=flow.locator('[data-pipeline-jump]'),step=flow.getByRole('button',{name:'Advance one step'}),
   packet=flow.locator('.pipeline-packet'),status=flow.locator('[data-pipeline-receipts]'),progress=flow.locator('progress');
  await jump.selectOption('6');
  await expect(packet).toHaveAttribute('data-packet-progress','0');
  await expect(flow.locator('[data-clock-segment]')).toHaveCount(3);
  await expect(status).toHaveAttribute('data-pipeline-receipts','0');
  for(let i=0;i<3;i++)await step.click();
  await expect(status).toHaveAttribute('data-pipeline-receipts','0');
  await expect(packet).toHaveAttribute('data-packet-progress','0');
  await step.click();
  await expect(status).toHaveAttribute('data-pipeline-receipts','1');
  await expect(packet).toHaveAttribute('data-packet-progress','1');
  while(await step.isEnabled())await step.click();
  await expect(progress).toHaveAttribute('value','1');
  await jump.selectOption('7');
  await expect(step).toBeEnabled();
  await expect.poll(async()=>Number(await progress.getAttribute('value'))).toBeLessThan(1);
  await flow.getByRole('button',{name:'Play full pipeline'}).click();
  await page.clock.fastForward(3000);
  await expect(progress).toHaveAttribute('value','1');
  await flow.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(progress).toHaveAttribute('value','0');
 });
}

test('LAB-05/06/12: classification and touch/keyboard edits recompute one teaching snapshot',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?open=perception');
 const flow=page.locator('#perception-pipeline'),jump=flow.locator('[data-pipeline-jump]');
 await jump.selectOption('2');
 await flow.getByText('Clustering comparison',{exact:true}).click();
 await expect(flow.locator('[data-pipeline-cloud-compare]')).toContainText('KdTree + BFS7');
 await flow.getByText('Parameters and fault injection',{exact:true}).click();
 await flow.getByRole('slider',{name:'INS C arrival'}).fill('20');
 await jump.selectOption('3');
 await expect(flow.locator('[data-pipeline-pose="C"]')).toHaveAttribute('data-selected','true');
 await flow.getByRole('slider',{name:'Minimum point height'}).fill('0.61');
 await flow.getByRole('slider',{name:'Maximum point height'}).fill('0.65');
 await jump.selectOption('2');await expect(flow.locator('[data-pipeline-now]')).toContainText('No points after filtering');
 await flow.getByRole('button',{name:'Reset parameters'}).click();
 await jump.selectOption('4');
 const cone=flow.locator('[data-pipeline-cone]');
 const old=await cone.getAttribute('cx');
 await cone.focus();await cone.press('ArrowLeft');
 await expect(cone).not.toHaveAttribute('cx',old!);
 await cone.scrollIntoViewIfNeeded();
 const location=await cone.boundingBox();
 const client=await page.context().newCDPSession(page);
 await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const x=location!.x+location!.width/2,y=location!.y+location!.height/2;
 const beforeDrag=await cone.getAttribute('cx');
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-20,y}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(cone).not.toHaveAttribute('cx',beforeDrag!);
 await expect(flow.locator('[data-pipeline-consumed]')).toHaveAttribute('data-pipeline-consumed','0');
});

test('LAB-10/11/13: losing the processed-ID record is a counterexample, rewinding clears it',async({page})=>{
 await page.goto('/?open=perception');
 const flow=page.locator('#perception-pipeline'),jump=flow.locator('[data-pipeline-jump]');
 await flow.getByText('Parameters and fault injection',{exact:true}).click();
 await flow.locator('[data-pipeline-fault]').selectOption('lost-record');
 await jump.selectOption('7');
 const step=flow.getByRole('button',{name:'Advance one step'});
 while(await step.isEnabled())await step.click();
 await expect(flow.locator('[data-pipeline-consumed]')).toHaveAttribute('data-pipeline-consumed','2');
 await expect(flow.locator('[data-pipeline-recovery-log]')).toContainText('Consumed again after record loss');
 await jump.selectOption('1');
 await expect(flow.locator('[data-pipeline-consumed]')).toHaveAttribute('data-pipeline-consumed','0');
 await jump.selectOption('7');
 await expect(flow.locator('[data-pipeline-consumed]')).toHaveAttribute('data-pipeline-consumed','1');
});
