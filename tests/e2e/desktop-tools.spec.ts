import {test,expect} from '@playwright/test';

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
 await timer.getByRole('spinbutton',{name:'Duration (seconds)'}).fill('1');await timer.getByRole('button',{name:'Start'}).click();
 await expect(timer.locator('[data-clock="timer"]')).toHaveText('00:00:00',{timeout:5000});
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();await page.locator('#quick-settings').getByRole('button',{name:'Notifications'}).click();
 await expect(page.locator('#window-notifications').getByText('Timer finished',{exact:true})).toHaveCount(1);
});

test('raster file preview, rotation, zoom and unsupported file rejection',async({page})=>{
 await page.goto('/?open=imageviewer');const app=page.locator('#window-imageviewer');
 const input=app.getByLabel('Choose image');
 await input.setInputFiles({name:'one.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')});
 const image=app.getByRole('img',{name:'one.png'});await expect(image).toBeVisible();
 await app.getByRole('button',{name:'Rotate right'}).click();await expect(image).toHaveAttribute('style',/rotate\(90deg\)/);
 await app.getByRole('slider',{name:/Zoom/}).fill('150');await expect(image).toHaveAttribute('style',/scale\(1\.5\)/);
 await input.setInputFiles({name:'active.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
 await expect(app.getByRole('alert')).toHaveText('File could not be opened.');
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
