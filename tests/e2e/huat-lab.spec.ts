import {test,expect} from '@playwright/test';

const url='https://huat-kerwin-labwork.pages.dev/';

test('Workbench opens HUAT Labwork without loading the external site until a user activates a link',async({page,context})=>{
 let requests=0;
 await context.route(url+'**',async route=>{requests++;await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Course site fixture</title>'})});
 await page.goto('/');
 await expect(page.locator('#window-workbench .hero-actions button')).toHaveCount(2);
 const shortcut=page.getByRole('button',{name:/HUAT Labwork.*Win7 course archive/});
 await shortcut.focus();
 await page.keyboard.press('Enter');
 const app=page.locator('#window-huatlab');
 await expect(app.getByRole('heading',{name:'HUAT Labwork'})).toBeVisible();
 await expect(page).toHaveURL(/open=huatlab/);
 await expect(app.getByRole('link',{name:'Browse university projects'})).toHaveAttribute('href',url+'projects/');
 await expect(page.locator('iframe')).toHaveCount(0);
 expect(requests).toBe(0);
 const launch=app.getByRole('link',{name:'Enter the Win7 lab'});
 await expect(launch).toHaveAttribute('rel','noopener noreferrer');
 const pending=page.waitForEvent('popup');
 await launch.click();
 const popup=await pending;
 await popup.waitForURL(url);
 expect(requests).toBe(1);
 await expect(app).toBeVisible();
});

test('HUAT Labwork deep link fits 320px and remains discoverable in the launcher',async({page})=>{
 await page.setViewportSize({width:320,height:720});
 await page.goto('/?open=huatlab');
 const win=page.locator('#window-huatlab');
 await expect(win.getByRole('heading',{name:'HUAT Labwork'})).toBeVisible();
 const overflow=await win.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);
 await page.getByRole('button',{name:'Show applications'}).click();
 await expect(page.locator('.app-grid').getByRole('button',{name:/HUAT Labwork/})).toBeVisible();
});
