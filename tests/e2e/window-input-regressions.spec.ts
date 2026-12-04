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
 const overview=page.getByRole('region',{name:'Activities overview'});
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
