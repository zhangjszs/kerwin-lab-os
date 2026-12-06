import {test,expect} from '@playwright/test';

for(const width of [1440,390])test('keyboard workspace cycling keeps its focus on empty and populated workspaces at '+width,async({page})=>{
 await page.setViewportSize({width,height:840});
 await page.goto('/?open=terminal');
 const terminal=page.locator('#window-terminal');
 const activities=page.getByRole('button',{name:'Activities',exact:true});
 await expect(terminal).toBeFocused();
 await page.keyboard.press('Control+Alt+ArrowRight');
 await expect(terminal).toBeHidden();
 await expect(activities).toBeFocused();
 await page.keyboard.press('Control+Alt+ArrowLeft');
 await expect(terminal).toBeFocused();
});

for(const width of [1440,390])test('Vision 3.0 names, moves, restores and closes a public item at '+width,async({page})=>{
 await page.setViewportSize({width,height:840});
 await page.goto('/?open=notebook&note=physics');
 const notebook=page.locator('#window-notebook');
 const note=notebook.getByRole('heading',{name:'Physics engine & visualization'});
 await expect(note).toBeVisible();

 const settings=page.getByRole('button',{name:'Launch Settings',exact:true});
 await settings.click();
 await page.getByRole('checkbox',{name:'Remember window layout'}).check();
 const activities=page.getByRole('button',{name:'Activities',exact:true});
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 await activities.click();
 await overview.getByRole('button',{name:'Workspace names'}).click();
 await overview.getByRole('textbox',{name:'Workspace 2',exact:true}).fill('Reading');
 await overview.getByRole('button',{name:'Save',exact:true}).click();
 await overview.getByRole('button',{name:'Move a window'}).click();
 await overview.getByRole('combobox',{name:'Window',exact:true}).selectOption('notebook');
 await overview.getByRole('combobox',{name:'Destination workspace'}).selectOption('1');
 await overview.getByRole('button',{name:'Move',exact:true}).click();
 await expect(overview.getByRole('button',{name:/^Workspace 1/})).toHaveAttribute('aria-pressed','true');
 await expect(notebook).toHaveAttribute('data-workspace','2');
 await page.keyboard.press('Escape');
 await expect(page.locator('#window-settings')).toBeFocused();
 await expect(notebook).toBeHidden();

 await page.getByRole('button',{name:'Quick settings',exact:true}).click();
 await page.getByRole('group',{name:'Workspaces'}).getByRole('button',{name:'Workspace 2 · Reading',exact:true}).click();
 await expect(note).toBeVisible();
 await expect(notebook).toBeFocused();
 await page.goto('/');
 if(width===1440){
  await expect(note).toBeVisible();
  await expect(notebook).toHaveAttribute('data-workspace','2');
 }else{
  // Mobile never overwrites its saved desktop snapshot; an explicit deep link still takes precedence.
  await page.goto('/?open=notebook&note=physics');
  await expect(note).toBeVisible();
 }
 await notebook.getByRole('button',{name:'Close Notebook',exact:true}).click();
 await expect(notebook).toHaveCount(0);
});
