import {test,expect} from '@playwright/test';
test('verbose first visit can skip a genuinely pending app module; next visit does not show startup',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('lab-os-boot-preferences'))localStorage.setItem('lab-os-boot-preferences',JSON.stringify({enabled:true,style:'verbose'}));});
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve});
 await page.route(/\/assets\/Workbench-[^/]+\.js$/,async route=>{await gate;await route.continue()});
 try{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  const boot=page.getByRole('dialog',{name:'Starting workspace…'});
  await expect(boot).toBeVisible();
  await expect(boot.getByText('Loading initial application')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(boot).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('lab-os-boot-seen'))).toBe('true');
 }finally{release()}
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 await page.reload();
 await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await expect(page.getByRole('combobox',{name:'Startup style'})).toHaveValue('verbose');
 await page.getByRole('checkbox',{name:'Startup animation'}).uncheck();
 await page.reload();
 await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
});
test('reduced motion bypasses boot and preserves mobile deep link',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?open=physvis');
 await expect(page.getByRole('dialog',{name:'Starting workspace…'})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Open online demo'})).toBeVisible();
 await expect(page.locator('.os')).toHaveClass(/mobile/);
});
