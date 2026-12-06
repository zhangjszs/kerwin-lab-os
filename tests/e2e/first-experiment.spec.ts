import {test,expect} from '@playwright/test';

for(const width of [1440,320])test('a new visitor can go from the desktop to a real experiment at '+width,async({page})=>{
 await page.setViewportSize({width,height:width===320?690:900});
 await page.goto('/');
 const workbench=page.locator('#window-workbench');
 const start=workbench.getByRole('button',{name:'Try an A* experiment'});
 await expect(start).toBeInViewport();
 expect(await start.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await expect(workbench.getByRole('button',{name:/HUAT Labwork.*Win7 course archive/})).toBeAttached();
 if(width===1440){await start.focus();await page.keyboard.press('Enter')}else await start.click();
 await expect(page).toHaveURL(/open=playground.*experiment=astar/);
 const app=page.locator('#window-playground');
 await expect(app.locator('[data-metric="path"]')).toHaveText('13');
 await expect(app.locator('[data-metric="path"]')).toBeInViewport();
 const compare=app.getByRole('button',{name:'Compare A* and uniform-cost search'});
 const table=app.getByRole('table',{name:'Same-grid search comparison'});
 await expect(table).toHaveCount(0);
 await compare.click();
 await expect(compare).toHaveAttribute('aria-pressed','true');
 await expect(table.locator('[data-comparison-algorithm="astar"] td')).toHaveText(['13','23']);
 await expect(table.locator('[data-comparison-algorithm="uniform"] td')).toHaveText(['13','81']);
 await app.getByRole('combobox',{name:'Algorithm'}).selectOption('uniform');
 await expect(table.locator('[data-comparison-algorithm="astar"] td')).toHaveText(['13','23']);
 await expect(app.locator('[data-metric="expanded"]')).toHaveText('81');
 await app.getByRole('button',{name:'Close the wall gap'}).click();
 await expect(app.getByText('No reachable path.')).toBeVisible();
 await expect(table.locator('[data-comparison-algorithm="astar"] td')).toHaveText(['—','45']);
 await expect(table.locator('[data-comparison-algorithm="uniform"] td')).toHaveText(['—','45']);
 await app.getByRole('button',{name:'Reopen the wall gap'}).click();
 await expect(app.locator('[data-metric="path"]')).toHaveText('13');
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 await app.getByRole('button',{name:'Reset experiment'}).click();
 await expect(app.getByRole('combobox',{name:'Algorithm'})).toHaveValue('astar');
 await expect(compare).toHaveAttribute('aria-pressed','false');
 await expect(table).toHaveCount(0);
 await expect(page.locator('iframe')).toHaveCount(0);
});

test('Chinese mobile setup reaches the localized experiment without a horizontal scroll',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,locale:'zh-CN',viewport:{width:320,height:690},isMobile:true,hasTouch:true});
 try {
  const page=await context.newPage();
  await page.goto('/');
  await page.getByRole('button',{name:'试做 A* 实验'}).tap();
  const app=page.locator('#window-playground');
  await app.getByRole('button',{name:'比较 A* 与一致代价搜索'}).tap();
  await expect(app.getByRole('table',{name:'同一网格的搜索对比'})).toBeVisible();
  expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 } finally { await context.close() }
});
