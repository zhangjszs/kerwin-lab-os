import {test,expect} from '@playwright/test';

test('contact entry opens real public contact links without an iframe',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Contact & links',exact:true}).click();
 const contacts=page.locator('#window-contacts');
 await expect(contacts.getByRole('heading',{name:'Kerwin Zhang'})).toBeVisible();
 for(const href of ['mailto:zhangjszs@foxmail.com','https://github.com/zhangjszs','https://zhangjszs.github.io/','https://blog.csdn.net/zcw_jszs','https://www.cnblogs.com/jszs0013/']){
  await expect(contacts.locator('a[href="'+href+'"]')).toBeVisible();
 }
 await expect(page).toHaveURL(/open=contacts/);
 await expect(page.locator('iframe')).toHaveCount(0);
});

test('mobile Chinese Contacts offers the Win7 lab portal as an external link',async({page})=>{
 await page.setViewportSize({width:320,height:844});
 await page.addInitScript(()=>localStorage.setItem('lab-os-language','zh-CN'));
 await page.goto('/?open=contacts');
 const portal=page.locator('#window-contacts').getByRole('link',{name:/返回 HUAT Win7 机房/});
 await expect(portal).toBeVisible();
 await expect(portal).toHaveAttribute('href','https://huat-kerwin-labwork.pages.dev/');
 await expect(portal).toHaveAttribute('target','_blank');
 await expect(portal).toHaveAttribute('rel','noopener noreferrer');
 await expect(page.locator('iframe')).toHaveCount(0);
});

test('calculator performs arithmetic and rejects code and division by zero',async({page})=>{
 await page.goto('/?open=calculator');const app=page.locator('#window-calculator');
 const input=app.getByRole('textbox',{name:'Expression'});
 await input.fill('2+3*4');await input.press('Enter');await expect(app.getByRole('status')).toHaveText('14');
 await app.getByRole('button',{name:'+' ,exact:true}).click();
 await app.getByRole('button',{name:'6',exact:true}).click();
 await app.getByRole('button',{name:'Calculate'}).click();await expect(app.getByRole('status')).toHaveText('20');
 await input.fill('0.1+0.2');await input.press('Enter');await expect(app.getByRole('status')).toHaveText('0.3');
 await input.fill('1e12+1');await input.press('Enter');await expect(app.getByRole('status')).toHaveText('1000000000001');
 await app.getByRole('button',{name:'-',exact:true}).click();
 await expect(input).toHaveValue('1000000000001-');
 await input.fill('-0');await input.press('Enter');await expect(app.getByRole('status')).toHaveText('0');
 for(const invalid of ['1/0','alert(1)']){
  await input.fill(invalid);await input.press('Enter');await expect(app.getByRole('status')).toHaveText('Invalid expression');
 }
 await app.getByRole('button',{name:'Clear'}).click();await expect(input).toHaveValue('');
});

test('text editor saves an explicit local draft and exports plaintext',async({page})=>{
 await page.goto('/?open=texteditor');const app=page.locator('#window-texteditor'),input=app.getByRole('textbox',{name:'Draft text'});
 await input.fill('ROS 2 experiment notes\nSensor calibration');
 await app.getByRole('button',{name:'Save draft'}).click();
 await expect(app.getByRole('status')).toHaveText('Draft saved in this browser.');
 await input.fill('unsaved');await page.reload();
 await expect(input).toHaveValue('ROS 2 experiment notes\nSensor calibration');
 const downloadPromise=page.waitForEvent('download');await app.getByRole('button',{name:'Download text'}).click();
 const download=await downloadPromise;expect(download.suggestedFilename()).toBe('lab-note.txt');
 const stream=await download.createReadStream();let body='';for await(const chunk of stream)body+=chunk.toString();
 expect(body).toBe('ROS 2 experiment notes\nSensor calibration');
});

test('mobile panel and contacts fit at 320 and 390 pixels',async({page})=>{
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});await page.goto('/?open=contacts');
  await expect(page.locator('#window-contacts')).toBeVisible();
  const bounds=await page.locator('.topbar').evaluate(el=>{
   const rect=(selector:string)=>el.querySelector(selector)!.getBoundingClientRect();
   const contact=rect('.contact-trigger'),clock=rect('.clock'),right=rect('.top-right');
   return {contactRight:contact.right,clockLeft:clock.left,clockRight:clock.right,rightLeft:right.left,width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth};
  });
  expect(bounds.contactRight).toBeLessThanOrEqual(bounds.clockLeft+1);
  expect(bounds.clockRight).toBeLessThanOrEqual(bounds.rightLeft+1);
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.width);
 }
});
