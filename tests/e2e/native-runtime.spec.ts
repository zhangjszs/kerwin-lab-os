import {test,expect} from '@playwright/test';

for(const width of [1440,390])test('saved hidden native apps defer initial imports and retain state after first activation at '+width,async({page})=>{
 await page.setViewportSize({width,height:840});
 const assets:string[]=[];
 page.on('request',request=>{
  const resource=new URL(request.url()).pathname.split('/').at(-1);
  if(/^(Terminal|Files|KnowledgeGraph|Playground)-.*\.js$/.test(resource??''))assets.push(resource!);
 });
 await page.addInitScript(()=>{
  const windows=['workbench','terminal','graph','files','playground'].map((appId,index)=>({appId,workspace:index===0?0:index===1?1:2,x:90,y:60,width:780,height:620,z:index+1,maximized:false,minimized:false}));
  localStorage.setItem('lab-os-remember-layout','true');
  localStorage.setItem('lab-os-layout-v1',JSON.stringify({version:1,workspace:0,active:'workbench',windows}));
 });
 await page.goto('/',{waitUntil:'networkidle'});
 await expect(page.getByRole('heading',{name:'Featured project'})).toBeVisible();
 await expect(page.locator('#window-terminal')).toHaveAttribute('data-workspace','2');
 expect(assets).toEqual([]);

 const quick=page.getByRole('button',{name:'Quick settings',exact:true});
 const workspaces=page.getByRole('group',{name:'Workspaces'});
 await quick.click();await workspaces.getByRole('button',{name:'Workspace 2',exact:true}).click();
 const command=page.getByRole('textbox',{name:'Terminal command'});
 await command.fill('live input survives');
 expect(assets).toHaveLength(1);
 expect(assets[0]).toMatch(/^Terminal-/);
 await quick.click();await workspaces.getByRole('button',{name:'Workspace 1',exact:true}).click();
 await expect(command).toBeHidden();
 await quick.click();await workspaces.getByRole('button',{name:'Workspace 2',exact:true}).click();
 await expect(command).toHaveValue('live input survives');
 expect(assets).toHaveLength(1);
});
