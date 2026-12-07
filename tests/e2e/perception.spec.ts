import {expect,test} from '@playwright/test';

test.use({launchOptions:{args:['--enable-unsafe-swiftshader']}});

test('driving scene is lazy, supports the original modes and cleans up on close',async({page})=>{
 const chunks:string[]=[];const errors:string[]=[];
 page.on('request',request=>{if(/\/(?:PerceptionLab|perception-scene|three\.module)-[^/]+\.js/.test(request.url()))chunks.push(request.url())});
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 expect(chunks).toEqual([]);
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 const scene=app.locator('[data-perception-scene]');
 await expect(app.getByRole('heading',{name:'Driving Perception'})).toBeVisible();
 await expect(scene).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(scene.locator('[data-fsac-total]')).toHaveText(/^[1-9]\d*$/);
 await expect(scene.locator('[data-fsac-visible]')).toHaveText(/^\d+$/);
 await app.getByRole('combobox',{name:'Select course'}).selectOption('skidpad');
 await app.getByRole('button',{name:'Raw returns'}).click();
 await expect(app.getByRole('button',{name:'Raw returns'})).toHaveAttribute('aria-pressed','true');
 await app.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(scene).toHaveAttribute('data-mode','planning');
 await app.getByRole('button',{name:'Pause 3D simulation'}).click();
 await expect(app.getByRole('button',{name:'Resume 3D simulation'})).toBeVisible();
 await app.getByRole('button',{name:'Minimize Driving Perception'}).click();
 await expect(scene).toHaveAttribute('data-visible','false');
 await page.getByRole('button',{name:/Driving Perception/}).first().click();
 await expect(scene).toHaveAttribute('data-visible','true');
 await app.getByRole('button',{name:'Close Driving Perception'}).click();
 await expect(app).toHaveCount(0);
 expect(chunks.some(url=>url.includes('/three.module-'))).toBe(true);
 expect(errors).toEqual([]);
});

test('mobile without WebGL falls back to the programmatic static track',async({page})=>{
 await page.setViewportSize({width:320,height:640});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
   if(kind.startsWith('webgl'))return null;
   return Reflect.apply(original,this,[kind,...args]);
  } as typeof original;
 });
 await page.goto('/?open=perception');
 const app=page.locator('#window-perception');
 await expect(app.getByRole('img',{name:'Procedural track overview'})).toBeVisible();
 await expect(app.getByRole('status')).toContainText('WebGL is unavailable');
 await expect(app.locator('iframe')).toHaveCount(0);
 expect(await app.evaluate(e=>e.scrollWidth)).toBeLessThanOrEqual(321);
});

test('new visitor follows Workbench to the driving demo and ROS 2 evidence on a narrow screen',async({page})=>{
 await page.setViewportSize({width:320,height:690});
 await page.emulateMedia({reducedMotion:'reduce'});
 const snapshots:string[]=[];
 page.on('request',r=>{if(r.url().endsWith('/github-snapshot.json'))snapshots.push(r.url())});
 await page.goto('/');
 const workbench=page.locator('#window-workbench');
 const start=workbench.getByRole('button',{name:'Try the driving demo',exact:true});
 await expect(start).toBeInViewport();
 await start.click();
 await expect(page).toHaveURL(/open=perception/);
 const app=page.locator('#window-perception');
 const scene=app.locator('[data-perception-scene]');
 await expect(scene).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(app.getByText('Start with raw returns and cone clusters.',{exact:true})).toBeVisible();
 await expect(app.getByRole('button',{name:'Resume 3D simulation'})).toBeInViewport();
 await expect(app.getByRole('button',{name:'Planning',exact:true})).toBeHidden();
 await app.getByRole('button',{name:'Raw returns'}).click();
 await expect(app.getByRole('button',{name:'Raw returns'})).toHaveAttribute('aria-pressed','true');
 await app.getByRole('button',{name:'Cone clusters'}).click();
 await expect(app.getByRole('button',{name:'Cone clusters'})).toHaveAttribute('aria-pressed','true');
 await app.getByText('More controls',{exact:true}).click();
 await app.getByRole('button',{name:'Planning',exact:true}).click();
 await expect(scene).toHaveAttribute('data-mode','planning');
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 await app.getByRole('button',{name:'View ROS 2 project'}).click();
 const project=page.locator('#window-ros2');
 await expect(project.getByText('My contribution',{exact:true})).toBeVisible();
 await expect(project.getByText(/They do not validate the real car/)).toBeVisible();
 await expect(project.getByRole('link',{name:'Read project introduction'})).toHaveAttribute('href','https://zhangjszs.github.io/projects/ros2-lts-final/');
 await expect(project.getByRole('link',{name:'View GitHub source'})).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
 await expect(project.locator('.preview-activity')).not.toHaveAttribute('open','');
 expect(snapshots).toEqual([]);
 await project.getByRole('button',{name:'Try the driving demo',exact:true}).click();
 await expect(scene).toBeVisible();
 await expect(scene).toHaveAttribute('data-mode','planning');
});
