import {test,expect} from '@playwright/test';

for(const width of [1440,320])test('Quick Settings switches between named workspaces without the overview at '+width,async({page})=>{
 await page.setViewportSize({width,height:700});
 const label='محطة التجارب المختبرية الطويلة';
 await page.addInitScript(label=>localStorage.setItem('lab-os-workspace-names-v1',JSON.stringify({1:label})),label);
 await page.goto('/?open=terminal');
 const terminal=page.locator('#window-terminal'),command=terminal.getByRole('textbox',{name:'Terminal command'});
 await command.fill('unsent through switch');
 const trigger=page.getByRole('button',{name:'Quick settings',exact:true}),panel=page.locator('#quick-settings');
 const workspaces=panel.getByRole('group',{name:'Workspaces'});
 await trigger.click();
 await expect(workspaces.getByRole('button',{name:'Workspace 1',exact:true})).toHaveAttribute('aria-pressed','true');
 const named=workspaces.getByRole('button',{name:'Workspace 2 · '+label,exact:true});
 await expect(named).toBeVisible();
 expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await named.press('Enter');
 await expect(panel).toHaveCount(0);
 await expect(trigger).toBeFocused();
 await expect(terminal).toBeHidden();
 await expect(page.getByRole('dialog',{name:'Activities overview'})).toHaveCount(0);
 await expect(page).not.toHaveURL(/open=terminal/);

 await trigger.click();
 await expect(named).toHaveAttribute('aria-pressed','true');
 await panel.getByRole('button',{name:'Yaru Dark',exact:true}).click();
 await page.keyboard.press('Escape');
 await expect(panel).toHaveCount(0);
 await expect(trigger).toBeFocused();

 await trigger.click();
 await workspaces.getByRole('button',{name:'Workspace 1',exact:true}).click();
 await expect(terminal).toBeFocused();
 await expect(command).toHaveValue('unsent through switch');
 await expect(page).toHaveURL(/open=terminal/);
 await trigger.click();
 await panel.getByRole('button',{name:'Yaru Light',exact:true}).click();
 await page.keyboard.press('Escape');
 await expect(terminal).toBeFocused();
});
