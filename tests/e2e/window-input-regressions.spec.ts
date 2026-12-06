import {expect,test} from '@playwright/test';

test('Code Editor receives editing shortcuts without tiling or cycling the window',async({page})=>{
 await page.goto('/?open=codeeditor');
 const frame=page.locator('#window-codeeditor');
 const source=frame.getByRole('textbox',{name:'Source code'});
 await source.fill('const value = 1;');
 await source.press('Alt+Shift+ArrowLeft');
 await expect(frame).not.toHaveClass(/\btiled\b/);
 await expect(source).toBeFocused();
 await source.press('Alt+Backquote');
 await expect(source).toBeFocused();
 await expect(frame).toHaveClass(/\bfocused\b/);
});

test('Escape returns keyboard focus to the active frame after Launcher and Overview close',async({page})=>{
 await page.goto('/?open=terminal');
 const frame=page.locator('#window-terminal');
 await expect(frame).toBeFocused();
 await page.keyboard.press('Control+k');
 const search=page.getByRole('textbox',{name:'Search applications'});
 await expect(search).toBeFocused();
 await search.press('Escape');
 await expect(search).toHaveCount(0);
 await expect(frame).toBeFocused();

 await page.keyboard.press('Control+Alt+o');
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 await expect(overview).toBeVisible();
 await overview.getByRole('button',{name:'Activate Terminal'}).focus();
 await page.keyboard.press('Escape');
 await expect(overview).toHaveCount(0);
 await expect(frame).toBeFocused();
});

test('long Terminal output leaves the prompt in its scroll viewport',async({page})=>{
 await page.goto('/?open=terminal');
 const frame=page.locator('#window-terminal');
 const terminal=frame.locator('.terminal');
 const command=terminal.getByRole('textbox',{name:'Terminal command'});
 for(let i=0;i<8;i++){
  await command.fill('help');
  await command.press('Enter');
 }
 await expect(terminal.locator('.term-output')).toHaveCount(8);
 await expect.poll(()=>terminal.evaluate(container=>{
  const viewport=container.getBoundingClientRect();
  const input=container.querySelector('input')!.getBoundingClientRect();
  return container.scrollHeight>container.clientHeight&&
    container.scrollHeight-container.clientHeight-container.scrollTop<=1&&
    input.top>=viewport.top&&input.bottom<=viewport.bottom;
 })).toBe(true);
});


test('move-and-follow shortcut keeps window contents, geometry and workspace focus',async({page})=>{
 await page.goto('/?open=codeeditor');
 const frame=page.locator('#window-codeeditor');
 const source=frame.getByRole('textbox',{name:'Source code'});
 await source.fill('const preserved = true;');
 await source.press('Control+Alt+Shift+ArrowRight');
 await expect(source).toBeFocused();
 await expect(frame).toHaveAttribute('data-workspace','1');
 await frame.focus();
 const before=await frame.boundingBox();
 expect(before).not.toBeNull();
 await page.keyboard.press('Control+Alt+Shift+ArrowLeft');
 await expect(frame).toHaveAttribute('data-workspace','3');
 await expect(frame).toBeFocused();
 expect(await frame.boundingBox()).toEqual(before);
 await expect(frame).not.toHaveClass(/tiled/);
 await page.keyboard.down('Control');
 await page.keyboard.down('Alt');
 await page.keyboard.down('Shift');
 await page.keyboard.down('ArrowRight');
 await expect(frame).toHaveAttribute('data-workspace','1');
 // A held shortcut should not keep carrying the window across workspaces.
 await page.keyboard.down('ArrowRight');
 await expect(frame).toHaveAttribute('data-workspace','1');
 for(const key of ['ArrowRight','Shift','Alt','Control'])await page.keyboard.up(key);
 await expect(source).toHaveValue('const preserved = true;');
 await page.keyboard.press('Control+Alt+ArrowRight');
 await expect(frame).toBeHidden();
 await page.keyboard.press('Control+Alt+ArrowLeft');
 await expect(frame).toBeFocused();
});

test('unchanged viewport does not rewrite saved layout; real resize still persists',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('lab-os-remember-layout','true');
  document.addEventListener('DOMContentLoaded',()=>{
   const native=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key==='lab-os-layout-v1'){
     const root=document.documentElement;
     root.dataset.layoutWrites=String(Number(root.dataset.layoutWrites??0)+1);
    }
    return native.call(this,key,value);
   };
  });
 });
 await page.goto('/?open=workbench');
 await expect(page.locator('#window-workbench .app-footer')).toBeVisible();
 const storedWidth=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lab-os-layout-v1')??'null')?.windows.find((w:{appId:string})=>w.appId==='workbench')?.width??0);
 await expect.poll(storedWidth).toBeGreaterThan(700);
 const initialWidth=await storedWidth();
 await page.setViewportSize({width:740,height:600});
 // Wait for the saved geometry from this resize, not the initial mount write.
 await expect.poll(storedWidth).toBeLessThan(initialWidth);
 const count=await page.locator('html').getAttribute('data-layout-writes');
 await page.evaluate(()=>new Promise<void>(done=>{
  window.dispatchEvent(new Event('resize'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>done()));
 }));
 await expect(page.locator('html')).toHaveAttribute('data-layout-writes',count!);
});

test('Launcher resets its query on reopen without modifying the running app',async({page})=>{
 await page.goto('/?open=codeeditor');
 const window=page.locator('#window-codeeditor');
 const editor=window.getByRole('textbox',{name:'Source code'});
 await editor.fill('const preserved = true;');
 const trigger=page.getByRole('button',{name:'Show applications'});
 await trigger.click();
 const search=page.getByRole('textbox',{name:'Search applications'});
 await search.fill('physvis');
 await expect(page.locator('.app-grid').getByRole('button',{name:/PhysVis/})).toBeVisible();
 await search.press('Escape');
 await trigger.click();
 await expect(search).toHaveValue('');
 await search.press('Escape');
 await expect(editor).toHaveValue('const preserved = true;');
});
