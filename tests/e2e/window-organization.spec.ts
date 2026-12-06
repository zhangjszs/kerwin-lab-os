import {test,expect} from '@playwright/test';

for(const width of [1440,390])test('Activities moves a live window without following it at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.addInitScript(()=>localStorage.setItem('lab-os-workspace-names-v1','{"2":"Build"}'));
 await page.goto('/?open=explorer');
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 const terminal=page.locator('#window-terminal'),input=terminal.getByRole('textbox',{name:'Terminal command'});
 await input.fill('unfinished terminal command');

 const activities=page.getByRole('button',{name:'Activities',exact:true}),overview=page.getByRole('dialog',{name:'Activities overview'});
 const openMove=overview.getByRole('button',{name:'Move a window'}),windowSelect=overview.getByRole('combobox',{name:'Window',exact:true});
 const destination=overview.getByRole('combobox',{name:'Destination workspace'}),move=overview.getByRole('button',{name:'Move',exact:true});
 await activities.click();
 await openMove.click();
 await expect(windowSelect).toBeFocused();
 await expect(windowSelect).toHaveValue('terminal');
 await expect(move).toBeDisabled();
 await expect(destination.locator('option[value="0"]')).toHaveCount(0);
 await expect(destination.locator('option[value="2"]')).toHaveText('Workspace 3 · Build');
 await destination.selectOption('2');
 await destination.press('Escape');
 await expect(openMove).toBeFocused();
 await expect(terminal).toHaveAttribute('data-workspace','1');

 await openMove.click();
 await destination.selectOption('2');
 await move.press('Enter');
 await expect(openMove).toBeFocused();
 await expect(overview.getByRole('status')).toHaveText('Moved Terminal to Workspace 3 · Build.');
 await expect(overview.getByRole('button',{name:/^Workspace 1/})).toHaveAttribute('aria-pressed','true');
 await expect(terminal).toHaveAttribute('data-workspace','3');
 await expect(terminal).toBeHidden();
 await page.keyboard.press('Escape');
 await expect(overview).toHaveCount(0);
 await expect(page.locator('#window-explorer')).toBeFocused();
 await expect(page).toHaveURL(/open=explorer/);

 await activities.click();
 await overview.getByRole('button',{name:'Activate Terminal',exact:true}).click();
 await expect(terminal).toBeVisible();
 await expect(input).toHaveValue('unfinished terminal command');
 await expect(terminal).toHaveAttribute('data-workspace','3');
});
