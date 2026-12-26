import {test,expect} from '@playwright/test';

test('cold Quick Settings has its own layout and does not log the boot window',async({page})=>{
 await page.setViewportSize({width:320,height:844});
 await page.goto('/');
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();
 const actions=page.locator('#quick-settings .quick-settings-actions');
 await expect(actions).toHaveCSS('display','flex');
 await expect(actions).toHaveCSS('gap','8px');
 await expect(actions).toHaveCSS('flex-wrap','wrap');
 const layout=await actions.evaluate(el=>{
  const parent=el.getBoundingClientRect();
  const [first,second]=Array.from(el.children,c=>c.getBoundingClientRect());
  return {
   inside:[first,second].every(rect=>rect.left>=parent.left-1&&rect.right<=parent.right+1),
   separation:Math.abs(first.top-second.top)<1?second.left-first.right:second.top-first.bottom,
  };
 });
 expect(layout.inside).toBe(true);
 expect(layout.separation).toBeGreaterThanOrEqual(7);
 expect(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/^(?:utilities|MediaTools|desktop-tools)-.+\.(?:css|js)$/.test(new URL(e.name).pathname.split("/").pop()??"")))).toBe(false);
 await actions.getByRole('button',{name:'Notifications'}).click();
 const notices=page.locator('#window-notifications');
 await expect(notices.getByText('Window opened',{exact:true})).toHaveCount(1);
 await expect(notices.locator('.tool-list')).not.toContainText('Workbench');
 await page.reload();
 await expect(notices.getByText('No notifications',{exact:true})).toBeVisible();
});

test('monitor reports actual window state and browser metrics',async({page})=>{
 await page.goto('/?open=systemmonitor');const app=page.locator('#window-systemmonitor');
 await expect(app.getByRole('heading',{name:'System Monitor'})).toBeVisible();
 await expect(app.getByText('Browser metrics only; no host CPU or RAM utilization.')).toBeVisible();
 await expect(app.locator('.tool-list')).toContainText('System Monitor');
 await expect(app.locator('.tool-list')).toContainText('Active');
 await expect(app.getByText('Logical processors')).toBeVisible();
 await expect(app.getByText('JavaScript heap (MiB)')).toBeVisible();
});

test('software center uses real registry and persists Dock pins; notifications record and clear events',async({page})=>{
 await page.goto('/?open=softwarecenter');const app=page.locator('#window-softwarecenter');
 await app.getByRole('textbox',{name:'Search applications'}).fill('code editor');
 const row=app.locator('article').filter({hasText:'Code Editor'});
 await expect(row).toHaveCount(1);
 await row.getByRole('button',{name:'Pin to Dock',exact:true}).click();
 await expect(row.getByRole('button',{name:'Unpin from Dock'})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('navigation',{name:'Application dock'}).getByRole('button',{name:'Launch Code Editor'})).toBeVisible();
 await page.reload();await expect(page.getByRole('navigation',{name:'Application dock'}).getByRole('button',{name:'Launch Code Editor'})).toBeVisible();
 await app.getByRole('textbox',{name:'Search applications'}).fill('code editor');
 await row.getByRole('button',{name:'Unpin from Dock'}).click();
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();
 await page.locator('#quick-settings').getByRole('button',{name:'Notifications'}).click();
 const notices=page.locator('#window-notifications');
 await expect(notices.getByText('App unpinned',{exact:true})).toBeVisible();
 await notices.getByRole('button',{name:'Clear notifications'}).click();
 await expect(notices.getByText('No notifications',{exact:true})).toBeVisible();
});

test('clock zone selection and timer completion reach the local event center',async({page})=>{
 await page.goto('/?open=clocks');const app=page.locator('#window-clocks');
 await app.getByRole('combobox',{name:'Time zone'}).selectOption('UTC');
 const watch=app.locator('section').filter({has:page.getByRole('heading',{name:'Stopwatch',exact:true})});
 await watch.getByRole('button',{name:'Start'}).click();await expect(watch.locator('[data-clock="stopwatch"]')).not.toHaveText('00:00:00',{timeout:5000});
 await watch.getByRole('button',{name:'Pause'}).click();await watch.getByRole('button',{name:'Reset'}).click();await expect(watch.locator('[data-clock="stopwatch"]')).toHaveText('00:00:00');
 const timer=app.locator('section').filter({has:page.getByRole('heading',{name:'Timer',exact:true})});
 const duration=timer.getByRole('spinbutton',{name:'Duration (seconds)'});
 const timerOutput=timer.locator('[data-clock="timer"]');
 await expect(timerOutput).toHaveText('00:01:00');
 await duration.fill('75');await expect(timerOutput).toHaveText('00:01:15');
 await duration.fill('0');await expect(timerOutput).toHaveText('00:00:00');
 await duration.fill('1');await expect(timerOutput).toHaveText('00:00:01');
 await timer.getByRole('button',{name:'Start'}).click();
 await expect(timer.locator('[data-clock="timer"]')).toHaveText('00:00:00',{timeout:5000});
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();await page.locator('#quick-settings').getByRole('button',{name:'Notifications'}).click();
 await expect(page.locator('#window-notifications').getByText('Timer finished',{exact:true})).toHaveCount(1);
});

// Small, uncompressed 24-bit bitmap with deterministic dimensions and no external fixture.
function bitmap(width:number,height:number):Buffer{
 const stride=(width*3+3)&~3,bytes=Buffer.alloc(54+stride*height,0x50);
 bytes.fill(0,0,54);bytes.write('BM');bytes.writeUInt32LE(bytes.length,2);bytes.writeUInt32LE(54,10);
 bytes.writeUInt32LE(40,14);bytes.writeInt32LE(width,18);bytes.writeInt32LE(height,22);
 bytes.writeUInt16LE(1,26);bytes.writeUInt16LE(24,28);return bytes;
}

test('raster zoom and rotation keep all edges reachable and release canvas storage',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?open=imageviewer');const app=page.locator('#window-imageviewer'),input=app.getByLabel('Choose image');
 const buffer=bitmap(700,610);
 await input.setInputFiles({name:'large.bmp',mimeType:'image/bmp',buffer});
 const image=app.getByRole('img',{name:'large.bmp'});
 await expect(image).toBeVisible();
 await expect(app.getByText('large.bmp · 700 × 610',{exact:true})).toBeVisible();
 const firstCanvas=(await image.elementHandle())!;
 expect(await image.evaluate((el:HTMLCanvasElement)=>Array.from(el.getContext('2d')!.getImageData(100,100,1,1).data))).toEqual([80,80,80,255]);
 const zoom=app.getByRole('slider',{name:/Zoom/}),vp=app.locator('.image-viewport');
 await zoom.fill('300');
 const reachEdges=async()=>{
  const edges=await vp.evaluate(el=>{
   const img=el.querySelector('canvas')!;
   const view=el.getBoundingClientRect();
   el.scrollTo(0,0);
   const start=img.getBoundingClientRect();
   el.scrollTo(el.scrollWidth,el.scrollHeight);
   const end=img.getBoundingClientRect();
   return {x:el.scrollLeft,y:el.scrollTop,left:start.left-view.left,top:start.top-view.top,
    right:view.left+el.clientLeft+el.clientWidth-end.right,bottom:view.top+el.clientTop+el.clientHeight-end.bottom};
  });
  expect(edges.x).toBeGreaterThan(0);expect(edges.y).toBeGreaterThan(0);
  for(const edge of [edges.left,edges.top,edges.right,edges.bottom])expect(edge).toBeGreaterThanOrEqual(-2);
 };
 await reachEdges();
 await app.getByRole('button',{name:'Rotate right'}).click();
 await expect(image).toHaveAttribute('style',/rotate\(90deg\)/);
 await reachEdges();
 await app.getByRole('button',{name:'Reset'}).click();await expect(zoom).toHaveValue('100');
 await input.setInputFiles({name:'active.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
 await expect(app.getByRole('alert')).toHaveText('File could not be opened.');
 await expect.poll(()=>firstCanvas.evaluate((el:HTMLCanvasElement)=>[el.width,el.height])).toEqual([0,0]);
 await input.setInputFiles({name:'next.bmp',mimeType:'image/bmp',buffer});
 const next=app.getByRole('img',{name:'next.bmp'});
 await expect(next).toBeVisible();
 const nextCanvas=(await next.elementHandle())!;
 await app.getByRole('button',{name:'Close Image Viewer'}).click();
 await expect(app).toHaveCount(0);
 await expect.poll(()=>nextCanvas.evaluate((el:HTMLCanvasElement)=>[el.width,el.height])).toEqual([0,0]);
});

test('PDF selection exposes native browser link and exact download without frames',async({page})=>{
 await page.goto('/?open=documentviewer');const app=page.locator('#window-documentviewer'),input=app.getByLabel('Choose PDF');
 const fixture=Buffer.from('%PDF-1.4\n% local signature fixture\n%%EOF\n');
 await input.setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:fixture});
 await expect(app.getByRole('link',{name:'Open PDF in browser'})).toHaveAttribute('href',/^blob:/);
 await expect(app.getByRole('link',{name:'Open PDF in browser'})).toHaveAttribute('target','_blank');
 const pending=page.waitForEvent('download');await app.getByRole('link',{name:'Download PDF'}).click();
 const download=await pending;expect(download.suggestedFilename()).toBe('fixture.pdf');
 const stream=await download.createReadStream();const chunks:Buffer[]=[];for await(const chunk of stream)chunks.push(Buffer.from(chunk));expect(Buffer.concat(chunks).equals(fixture)).toBe(true);
 await expect(page.locator('iframe')).toHaveCount(0);
 await input.setInputFiles({name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('<html>')});await expect(app.getByRole('alert')).toHaveText('File could not be opened.');
});

test('engineering calculator supports matrices, vectors and unit conversion',async({page})=>{
 await page.goto('/?open=engineeringcalc');const app=page.locator('#window-engineeringcalc');
 await app.getByRole('button',{name:'Calculate'}).click();await expect(app.getByRole('status')).toHaveText('-2');
 await app.getByRole('textbox',{name:'Input A'}).fill('1000000 1 -1 1000000');
 await app.getByRole('button',{name:'Calculate'}).click();await expect(app.getByRole('status')).toHaveText('1000000000001');
 await app.getByRole('combobox',{name:'Operation'}).selectOption('dot');await app.getByRole('button',{name:'Calculate'}).click();await expect(app.getByRole('status')).toHaveText('32');
 await app.getByRole('combobox',{name:'Operation'}).selectOption('speed');await app.getByRole('textbox',{name:'Value'}).fill('36');await app.getByRole('combobox',{name:'From unit'}).selectOption('km/h');await app.getByRole('combobox',{name:'To unit'}).selectOption('m/s');await app.getByRole('button',{name:'Calculate'}).click();await expect(app.getByRole('status')).toHaveText('10');
});

test('code editor imports, colors, saves and reloads source without execution',async({page})=>{
 await page.goto('/?open=codeeditor');const app=page.locator('#window-codeeditor'),input=app.getByRole('textbox',{name:'Source code'});
 const source='const n = 42;\n<script>window.evil=true</script>';
 await app.getByLabel('Choose source file').setInputFiles({name:'sample.ts',mimeType:'text/plain',buffer:Buffer.from(source)});
 await expect(input).toHaveValue(source);await expect(app.locator('[data-token="keyword"]').first()).toHaveText('const');
 await expect(app.locator('.code-preview script')).toHaveCount(0);
 await app.getByRole('button',{name:'Save draft'}).click();await expect(app.getByRole('status')).toHaveText('Draft saved in this browser.');
 await page.reload();await expect(input).toHaveValue(source);
 const mode=app.getByRole('combobox',{name:'Language'}),preview=app.locator('.code-preview');
 await mode.selectOption('C++');await input.fill('#include <vector>\nint n = 2; // note');
 await expect(preview.locator('[data-token=comment]')).toHaveText('// note');
 await expect(preview.locator('[data-token=keyword]')).toHaveText('int');
 await mode.selectOption('Python');await input.fill('x = 8 // 2 # floor');
 await expect(preview.locator('[data-token=comment]')).toHaveText('# floor');
 await mode.selectOption('JSON');await input.fill('{"ok":true,"val":3} // const');
 await expect(preview.locator('[data-token=keyword]')).toHaveText('true');
 await expect(preview.locator('[data-token=comment]')).toHaveCount(0);
 await mode.selectOption('JavaScript / TypeScript');await input.fill('const x = 1;'.repeat(1200));
 await expect.poll(()=>preview.textContent()).toHaveLength(14400);
 await expect(preview.locator('[data-token]')).toHaveCount(0);
 await app.getByRole('button',{name:'Syntax preview'}).click();await expect(preview).toHaveCount(0);
});

test('new desktop apps fit narrow mobile windows',async({page})=>{
 await page.setViewportSize({width:320,height:844});
 for(const id of ['systemmonitor','clocks','imageviewer','documentviewer','softwarecenter','notifications','engineeringcalc','codeeditor']){
  await page.goto('/?open='+id);const app=page.locator('#window-'+id);await expect(app).toBeVisible();
  await expect(app.locator('.utility-app')).toBeVisible();
  const dims=await app.locator('.window-content').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  expect(dims.scroll).toBeLessThanOrEqual(dims.width+1);
 }
});
