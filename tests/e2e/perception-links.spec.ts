import {test,expect} from '@playwright/test';
test.use({reducedMotion:'reduce'});
const links={
 cloud:'Point cloud walkthrough',
 pose:'Pose sync: which observation belongs to this frame?',
 clearance:'Path clearance: why reject a candidate?',
 handoff:'Route handoff: did we check the route we are sending?',
 latency:'End-to-end timing: did faster compute catch an earlier tick?',
} as const;
const pipelineTitle='One frame through the full pipeline';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test(`URL pipeline V18 result is paused and in focus at ${viewport.width}`,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('/?open=perception&lesson=pipeline&step=6&scenario=replace');
  const pipeline=page.locator('#perception-pipeline');
  await expect(pipeline).toHaveAttribute('data-pipeline-stage','handoff');
  await expect(pipeline).toHaveAttribute('data-pipeline-playing','false');
  await expect(pipeline.locator('[data-pipeline-event]')).toContainText('Blocked: different route version');
  await expect(pipeline.getByRole('heading',{name:pipelineTitle})).toBeFocused();
  await expect(pipeline.locator('[data-pipeline-now]')).toBeInViewport({ratio:.9});
  await page.reload();
  await expect(pipeline.locator('[data-pipeline-event]')).toContainText('Blocked: different route version');
  await expect(pipeline.getByRole('heading',{name:pipelineTitle})).toBeFocused();
 });
}

test('standalone lesson URLs focus headings while invalid and plain entry remain at the app introduction',async({page})=>{
 const app=page.locator('#window-perception');
 for(const [lesson,heading] of Object.entries(links)){
  await page.goto('/?open=perception&lesson='+lesson);
  await expect(app.getByRole('heading',{name:heading,exact:true})).toBeFocused();
  await expect(app.getByRole('heading',{name:heading,exact:true})).toBeInViewport({ratio:.9});
 }
 await page.goto('/?open=perception&lesson=pipeline&step=22&scenario=bad');
 await expect(app.locator('#perception-pipeline')).toHaveAttribute('data-pipeline-stage','scan');
 await expect(app.locator('[data-pipeline-mode]')).toHaveValue('stable');
 for(const suffix of ['','&lesson=invalid&step=6&scenario=revoke']){
  await page.goto('/?open=perception'+suffix);
  await expect(app.getByRole('heading',{name:'Driving Perception',exact:true})).toBeInViewport();
  await expect(app.getByRole('heading',{name:pipelineTitle})).not.toBeFocused();
 }
});

test('same window navigation, Back and Forward, and switching apps strip dedicated keys',async({page})=>{
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 await app.getByRole('button',{name:pipelineTitle,exact:true}).click();
 await expect(page).toHaveURL(/lesson=pipeline&step=1&scenario=stable/);
 await expect(app.getByRole('heading',{name:pipelineTitle})).toBeFocused();
 await app.locator('[data-pipeline-jump]').selectOption('3');
 await expect(app.locator('#perception-pipeline')).toHaveAttribute('data-pipeline-stage','pose');
 await app.getByRole('button',{name:pipelineTitle,exact:true}).click();
 await expect(app.locator('#perception-pipeline')).toHaveAttribute('data-pipeline-stage','scan');
 await expect(app.getByRole('heading',{name:pipelineTitle})).toBeFocused();
 await app.evaluate(el=>el.setAttribute('data-test-same-instance','true'));
 await app.getByRole('button',{name:links.cloud,exact:true}).click();
 await expect(page).toHaveURL(/lesson=cloud/);
 await expect(app.getByRole('heading',{name:links.cloud,exact:true})).toBeFocused();
 await page.goBack();
 await expect(page).toHaveURL(/lesson=pipeline&step=1&scenario=stable/);
 await expect(app.getByRole('heading',{name:pipelineTitle})).toBeFocused();
 await page.goForward();
 await expect(app.getByRole('heading',{name:links.cloud,exact:true})).toBeFocused();
 await expect(app).toHaveAttribute('data-test-same-instance','true');
 await app.getByRole('button',{name:'View ROS 2 project'}).click();
 await expect(page).toHaveURL(/\?open=ros2$/);
 const keys=new URL(page.url()).searchParams;
 for(const key of ['lesson','step','scenario'])expect(keys.has(key)).toBeFalsy();
 await page.goBack();
 await expect(page).toHaveURL(/open=perception&lesson=cloud/);
 await expect(app.getByRole('heading',{name:links.cloud,exact:true})).toBeFocused();
});


test('cold boot with motion leaves focus on the linked lesson',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/?open=perception&lesson=pose');
 const heading=page.locator('#window-perception').getByRole('heading',{name:links.pose,exact:true});
 await expect(heading).toBeFocused({timeout:10000});
 await expect(heading).toBeInViewport({ratio:.9});
});

test('mobile share includes current stage and scenario, with manual copy when the clipboard is denied',async({page})=>{
 await page.setViewportSize({width:320,height:640});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('Clipboard denied'))}});
 });
 await page.goto('/?open=perception&lesson=pipeline&step=1&scenario=stable&debug=1#unused');
 const pipeline=page.locator('#perception-pipeline');
 await pipeline.locator('[data-pipeline-mode]').selectOption('replace');
 await pipeline.locator('[data-pipeline-jump]').selectOption('5');
 await pipeline.getByText('Share this replay stage',{exact:true}).click();
 const share=pipeline.getByRole('textbox',{name:'Replay link'});
 const href=new URL('/?open=perception&lesson=pipeline&step=6&scenario=replace',page.url()).href;
 await expect(share).toHaveValue(href);
 await expect(pipeline.getByText('Opens this stage paused, with default inputs and no extra injected fault.')).toBeVisible();
 await pipeline.getByRole('button',{name:'Copy experiment link'}).click();
 await expect(share).toBeFocused();
 expect(await share.evaluate((el:HTMLInputElement)=>[el.selectionStart,el.selectionEnd])).toEqual([0,href.length]);
 await expect(page).toHaveURL(/debug=1#unused$/);
 await page.goto(href);
 await expect(pipeline.locator('[data-pipeline-event]')).toContainText('Blocked: different route version');
 await expect(pipeline).toHaveAttribute('data-pipeline-playing','false');
});

test('the desktop share button copies the live scenario and stage to the clipboard',async({context,page})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/?open=perception&lesson=pipeline&step=8&scenario=restart');
 const pipeline=page.locator('#perception-pipeline');
 await pipeline.getByText('Share this replay stage',{exact:true}).click();
 const copy=pipeline.getByRole('button',{name:'Copy experiment link'});
 await copy.click();
 const output=pipeline.getByText('Experiment link copied.',{exact:true});
 await expect(output).toBeVisible();
 let href=await page.evaluate(()=>navigator.clipboard.readText());
 expect(new URL(href).search).toBe('?open=perception&lesson=pipeline&step=8&scenario=restart');
 await pipeline.locator('[data-pipeline-jump]').selectOption('6');
 await expect(output).not.toBeVisible();
 await copy.click();
 await expect(output).toBeVisible();
 href=await page.evaluate(()=>navigator.clipboard.readText());
 expect(new URL(href).search).toBe('?open=perception&lesson=pipeline&step=7&scenario=restart');
});

test('a paused F001 result downloads an eight-stage synthetic CSV without future events',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?open=perception&lesson=pipeline&step=6&scenario=replace');
 const pipeline=page.locator('#perception-pipeline');
 await pipeline.getByText('F001 stage record',{exact:true}).click();
 const downloadPromise=page.waitForEvent('download');
 await pipeline.getByRole('button',{name:'Download stage record CSV'}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe('f001-synthetic-stage-record.csv');
 const stream=await download.createReadStream();
 const chunks=[];
 for await(const chunk of stream)chunks.push(chunk);
 const csv=Buffer.concat(chunks).toString('utf8');
 const lines=csv.trimEnd().split('\r\n');
 expect(lines).toHaveLength(9);
 expect(lines[6]).toContain(',handoff,blocked,mismatch,');
 expect(lines[6]).toContain(',V18,V17,true,');
 expect(lines[7]).toContain(',delivery,pending,');
 expect(lines[8]).toContain(',recovery,pending,');
 await expect(pipeline).toHaveAttribute('data-pipeline-playing','false');
});

test('an F001 fault export records what the receiver actually knows',async({page})=>{
 await page.goto('/?open=perception&lesson=pipeline&step=8&scenario=stable');
 const pipeline=page.locator('#perception-pipeline');
 await pipeline.getByText('Parameters and fault injection',{exact:true}).click();
 await pipeline.locator('[data-pipeline-fault]').selectOption('old-generation');
 await pipeline.locator('[data-pipeline-jump]').selectOption('7');
 // Old-generation rejection occurs in the delivery stage, before recovery.
 await expect(pipeline.locator('[data-pipeline-event]')).toContainText('Rejected: old generation');
 await pipeline.getByText('F001 stage record',{exact:true}).click();
 const pending=page.waitForEvent('download');
 await pipeline.getByRole('button',{name:'Download stage record CSV'}).click();
 const stream=await (await pending).createReadStream();
 const chunks=[];
 for await(const chunk of stream)chunks.push(chunk);
 const lines=Buffer.concat(chunks).toString('utf8').trimEnd().split('\r\n');
 expect(lines[0]).toContain('transport_event,transport_reason,transport_knowledge');
 expect(lines[7]).toContain(',oldRejected,Rejected: old generation,known,');
 expect(lines[7]).toContain(',1,1,0,false,');
});
