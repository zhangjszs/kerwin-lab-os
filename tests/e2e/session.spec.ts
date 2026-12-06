import {test,expect} from '@playwright/test';
const key='lab-os-layout-v1';
const frame={x:80,y:70,width:840,height:620,minimized:false,maximized:false,workspace:0};
const saved=JSON.stringify({version:1,workspace:0,active:'notebook',windows:[
 {...frame,appId:'explorer',z:1},{...frame,appId:'notebook',z:2}
],content:{explorer:'physvis',notebook:'physics'}});

test('opt-in restores both the project and note, deep links win and opt-out clears the snapshot',async({page})=>{
 await page.goto('/?open=explorer');
 const explorer=page.locator('#window-explorer'),notes=page.locator('#window-notebook');
 const settings=page.getByRole('button',{name:'Launch Settings',exact:true}),remember=page.getByRole('checkbox',{name:'Remember window layout'});
 const projects=page.getByRole('button',{name:'Launch Projects',exact:true});
 await settings.click();
 await expect(remember).not.toBeChecked();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBeNull();
 await remember.check();
 await projects.click();
 await explorer.getByRole('button',{name:'Details for PhysVis',exact:true}).click();
 await expect(explorer.locator('.project-preview')).toBeVisible();
 await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').content?.explorer,key)).toBe('physvis');

 await page.goto('/?open=notebook');
 await notes.getByRole('button',{name:/Physics engine & visualization/}).click();
 await expect(notes.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
 await page.goto('/');
 await expect(notes.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
 await projects.click();
 await expect(explorer.locator('.project-preview').getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();

 await page.goto('/?open=notebook&note=robotics');
 await expect(notes.getByRole('heading',{name:'Reproducible robotics validation'})).toBeVisible();
 await projects.click();
 await expect(explorer.locator('.project-preview').getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();
 await explorer.getByRole('button',{name:'← All results'}).click();
 await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').content?.explorer,key)).toBeUndefined();

 await settings.click();await remember.uncheck();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBeNull();
 await page.goto('/');
 await expect(notes).toHaveCount(0);
 await expect(explorer).toHaveCount(0);
});

test('mobile reads saved context without overwriting the desktop snapshot',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(({key,saved})=>{localStorage.setItem('lab-os-remember-layout','true');localStorage.setItem(key,saved)},{key,saved});
 await page.goto('/');
 const notes=page.locator('#window-notebook');
 await expect(notes.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
 await notes.getByRole('button',{name:/Reproducible robotics validation/}).click();
 await expect(notes.getByRole('heading',{name:'Reproducible robotics validation'})).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(saved);
});

test('stale saved public IDs and invalid explicit selections fall back safely',async({page})=>{
 await page.addInitScript(({key,saved})=>{
  const value=JSON.parse(saved);
  value.content.explorer='old-project-that-no-longer-exists';
  localStorage.setItem('lab-os-remember-layout','true');localStorage.setItem(key,JSON.stringify(value));
 },{key,saved});
 await page.goto('/?open=notebook&note=unknown');
 const notes=page.locator('#window-notebook'),explorer=page.locator('#window-explorer');
 await expect(notes.getByRole('heading',{name:'A workspace, not a monolith'})).toBeVisible();
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(explorer.getByRole('textbox',{name:'Search projects'})).toBeVisible();
 await expect(explorer.locator('.project-preview')).toHaveCount(0);
});
