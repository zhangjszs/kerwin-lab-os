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
