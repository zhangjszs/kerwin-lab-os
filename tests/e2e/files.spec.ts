import {test,expect} from '@playwright/test';
test('virtual files navigate, preview bundled notes, history, direct links and terminal paths',async({page})=>{
 await page.goto('/?open=files&path=%2Fnotes%2Fphysics.mdx');
 const files=page.locator('#window-files');await expect(files.getByRole('region',{name:'File preview'})).toBeVisible();
 await expect(files.locator('.files-preview pre')).toContainText('# Physics engine & visualization');
 await files.getByRole('button',{name:'List view'}).click();await expect(files.locator('.files-items')).toHaveClass(/list/);
 await files.getByRole('textbox',{name:'Search files'}).fill('robotics');await expect(files.locator('.file-item')).toHaveCount(1);
 await files.getByRole('button',{name:'Up',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/');
 await files.getByRole('button',{name:'Back',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/notes');
 await files.getByRole('button',{name:'Forward',exact:true}).click();await expect(files.locator('.files-location code')).toHaveText('/');
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 const term=page.locator('#window-terminal'),input=term.getByRole('textbox',{name:'Terminal command'});
 for(const cmd of ['cd /notes','pwd','cat physics.mdx']){await input.fill(cmd);await input.press('Enter')}
 await expect(term.locator('.term-output').last()).toContainText('# Physics engine & visualization');
 await expect(input).toBeFocused();
 await page.keyboard.type('pwd');await page.keyboard.press('Enter');await expect(term.locator('.term-output').last()).toHaveText('/notes');
 await input.fill('cat /etc/passwd');await input.press('Enter');await expect(term.locator('.term-output').last()).toHaveText('Virtual path not found.');
 await input.fill('open /projects/physvis/overview.md');await input.press('Enter');
 await expect(files.locator('.files-preview code')).toHaveText('/projects/physvis/overview.md');
 await expect(page).toHaveURL(/path=%2Fprojects%2Fphysvis%2Foverview.md/);
});
test('mobile invalid file path falls back to public root',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?open=files&path=%2Fetc%2Fpasswd');
 const files=page.locator('#window-files');await expect(files.locator('.files-location code')).toHaveText('/');await expect(files.locator('.file-item')).toHaveCount(6);
 await files.locator('[data-virtual-path="/notes"]').click();await files.getByRole('button',{name:'Open folder'}).click();await expect(files.locator('.files-location code')).toHaveText('/notes');
});

test('Files consumes repeated desktop path requests once and preserves back/forward history',async({page})=>{
 await page.goto('/?open=files&path=%2Fnotes');
 const files=page.locator('#window-files'),location=files.locator('.files-location code'),back=files.getByRole('button',{name:'Back',exact:true}),forward=files.getByRole('button',{name:'Forward',exact:true});
 await expect(location).toHaveText('/notes');await expect(back).toBeDisabled();
 await files.locator('[data-virtual-path="/notes/physics.mdx"]').click();await expect(files.locator('.files-preview pre')).toContainText('# Physics engine');
 await files.getByRole('button',{name:'Up',exact:true}).click();await expect(location).toHaveText('/');
 await back.click();await expect(location).toHaveText('/notes');await expect(back).toBeDisabled();await expect(forward).toBeEnabled();
 await forward.click();await expect(location).toHaveText('/');await expect(forward).toBeDisabled();
 const terminal=page.locator('#window-terminal');
 for(let i=0;i<2;i++){
  await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
  const input=terminal.getByRole('textbox',{name:'Terminal command'});await input.fill('open /projects/physvis/overview.md');await input.press('Enter');
  await expect(location).toHaveText('/projects/physvis');await expect(files.locator('.files-preview code')).toHaveText('/projects/physvis/overview.md');
 }
 await back.click();await expect(location).toHaveText('/');
 await back.click();await expect(location).toHaveText('/notes');await expect(back).toBeDisabled();
 await forward.click();await expect(location).toHaveText('/');
 await forward.click();await expect(location).toHaveText('/projects/physvis');await expect(forward).toBeDisabled();
});
