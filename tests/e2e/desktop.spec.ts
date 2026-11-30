import {test,expect} from '@playwright/test';
test('desktop explorer, lifecycle, terminal, theme and docs',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Featured project'})).toBeVisible();
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await page.getByRole('textbox',{name:'Search projects'}).fill('PhysVis');await expect(page.getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'Personal homepage'})).toHaveCount(0);
 await page.getByRole('button',{name:'Maximize Projects'}).click();await expect(page.locator('#window-explorer')).toHaveClass(/maximized/);await page.getByRole('button',{name:'Restore Projects'}).click();await page.getByRole('button',{name:'Minimize Projects'}).click();await expect(page.locator('#window-explorer')).toBeHidden();await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await expect(page.getByRole('textbox',{name:'Search projects'})).toHaveValue('PhysVis');
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();await page.getByRole('textbox',{name:'Terminal command'}).fill('open notebook');await page.getByRole('textbox',{name:'Terminal command'}).press('Enter');await expect(page.getByRole('heading',{name:'A workspace, not a monolith'})).toBeVisible();
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();await page.getByRole('button',{name:'Light',exact:true}).click();await expect(page.locator('.os')).toHaveClass(/theme-light/);await page.reload();await expect(page.locator('.os')).toHaveClass(/theme-light/);
});
test('deep link, sandbox, direct fallback and close',async({page})=>{await page.route('https://zhangjszs.github.io/physical-modelvis/**',r=>r.fulfill({contentType:'text/html',body:'<p>Fixture</p>'}));await page.goto('/?open=physvis');const frame=page.locator('iframe');await expect(frame).toHaveAttribute('src',/embed=os/);await expect(frame).toHaveAttribute('sandbox','allow-scripts allow-same-origin');await expect(page.getByRole('link',{name:'Open standalone'})).toBeVisible();await page.getByRole('button',{name:'Close PhysVis'}).click();await expect(frame).toHaveCount(0);});
test('mobile single-window mode',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('.os')).toHaveClass(/mobile/);await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await expect(page.locator('#window-workbench')).toBeHidden();await expect(page.locator('#window-explorer')).toBeVisible();await page.getByRole('button',{name:'Close Projects'}).click();await expect(page.locator('#window-workbench')).toBeVisible();});

test('Yaru default, personal links, settings popover, persistence and launcher',async({page})=>{
 await page.goto('/');
 const os=page.locator('.os');
 await expect(os).toHaveClass(/theme-light/);
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 await expect(page.getByRole('link',{name:'GitHub profile'})).toHaveAttribute('href','https://github.com/zhangjszs');
 await expect(page.getByRole('link',{name:'Personal homepage',exact:true})).toHaveAttribute('href','https://zhangjszs.github.io/');
 await expect(os).toHaveCSS('color','rgb(46, 46, 46)');
 await expect(page.locator('.window.focused')).toHaveCSS('background-color','rgb(250, 250, 250)');
 await expect(page.locator('.dock')).toHaveCSS('background-color','rgb(29, 29, 29)');
 await expect(page.locator('.topbar')).toHaveCSS('height','32px');
 const fonts=await page.evaluate(async()=>{const [ui,mono]=await Promise.all([document.fonts.load('400 14px Ubuntu'),document.fonts.load('400 14px "Ubuntu Mono"')]);return [ui.length,mono.length]});
 expect(fonts.every(n=>n>0)).toBeTruthy();
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();
 await expect(page.locator('#quick-settings')).toBeVisible();
 await page.getByRole('button',{name:'Yaru Dark',exact:true}).click();
 await expect(os).toHaveClass(/theme-dark/);
 await expect(os).toHaveCSS('color','rgb(242, 242, 242)');
 await expect(page.locator('.window.focused')).toHaveCSS('background-color','rgb(36, 36, 36)');
 await page.keyboard.press('Escape');
 await expect(page.locator('#quick-settings')).toHaveCount(0);
 await page.reload();await expect(os).toHaveClass(/theme-dark/);
 await page.keyboard.press('Control+k');await expect(page.getByRole('textbox',{name:'Search applications'})).toBeVisible();
 await page.getByRole('textbox',{name:'Search applications'}).fill('Projects');
 await page.locator('.app-grid').getByRole('button',{name:/Projects/}).click();
 await expect(page.locator('#window-explorer')).toBeVisible();
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await page.getByRole('button',{name:'Light',exact:true}).click();
 await page.reload();await expect(os).toHaveClass(/theme-light/);
});
for(const width of [320,390])test('mobile Yaru layout '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.goto('/');
 const os=page.locator('.os');await expect(os).toHaveClass(/mobile/);
 for(const theme of ['Light','Dark']){
   await page.getByRole('button',{name:'Quick settings',exact:true}).click();
   await page.getByRole('button',{name:'Yaru '+theme,exact:true}).click();
   await page.keyboard.press('Escape');
   await expect(os).toHaveClass(new RegExp('theme-'+theme.toLowerCase()));
   await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
   const dimensions=await page.locator('#window-workbench .window-content').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
   expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client+1);
   const bar=await page.locator('.clock').boundingBox(),left=await page.locator('.activities').boundingBox(),right=await page.locator('.quick-settings-trigger').boundingBox();
   expect(bar!.x).toBeGreaterThanOrEqual(left!.x+left!.width);expect(bar!.x+bar!.width).toBeLessThanOrEqual(right!.x);
 }
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-workbench')).toBeHidden();
 await page.getByRole('button',{name:'Close Projects'}).click();
 await expect(page.locator('#window-workbench')).toBeVisible();
});
