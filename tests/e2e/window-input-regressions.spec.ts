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
