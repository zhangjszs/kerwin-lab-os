import {test,expect} from '@playwright/test';

for(const width of [1440,390])test('workspace names save, cancel, follow numeric IDs and reset at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.goto('/?open=explorer');
 const trigger=page.getByRole('button',{name:'Activities',exact:true});
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 const edit=overview.getByRole('button',{name:'Workspace names'});
 await trigger.click();
 await edit.click();
 const first=overview.getByRole('textbox',{name:'Workspace 1'}),second=overview.getByRole('textbox',{name:'Workspace 2'});
 await expect(first).toBeFocused();
 await first.fill('  考研  ');
 await second.fill('<b>Build</b>');
 await overview.getByRole('button',{name:'Save',exact:true}).click();
 await expect(edit).toBeFocused();
 await expect(overview.getByRole('button',{name:/^考研/})).toBeVisible();
 await expect(overview.getByRole('button',{name:/^<b>Build<\/b>/})).toBeVisible();
 await expect(overview.locator('b')).toHaveCount(0);
 await overview.getByRole('button',{name:/^<b>Build<\/b>/}).click();
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 await expect(page.locator('#window-terminal')).toHaveAttribute('data-workspace','2');
 expect(await page.evaluate(()=>localStorage.getItem('lab-os-layout-v1'))).toBeNull();

 await page.reload();
 await trigger.click();
 await edit.click();
 await expect(first).toHaveValue('考研');
 await first.fill('unsaved');
 await first.press('Escape');
 await expect(edit).toBeFocused();
 await expect(overview.getByRole('button',{name:/^考研/})).toBeVisible();
 await edit.click();
 await first.fill('');
 await second.fill('');
 await first.press('Enter');
 await expect(edit).toBeFocused();
 await expect(overview.getByRole('button',{name:/^Workspace 1/})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('lab-os-workspace-names-v1'))).toBeNull();
});

test('custom names coexist with localized defaults and fit a narrow overview',async({browser})=>{
 const context=await browser.newContext({locale:'zh-CN',viewport:{width:320,height:700}});
 try{
  const page=await context.newPage();
  await page.addInitScript(()=>localStorage.setItem('lab-os-workspace-names-v1',JSON.stringify({0:'W'.repeat(32),1:8})));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
  await page.getByRole('button',{name:'活动',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'活动概览'});
  await expect(dialog.getByRole('button',{name:new RegExp('^'+'W'.repeat(32))})).toBeVisible();
  await expect(dialog.getByRole('button',{name:/^工作区 2/})).toBeVisible();
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 }finally{await context.close()}
});
