import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
test('desktop explorer, lifecycle, terminal, theme and docs',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'More to explore'})).toBeVisible();
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await page.getByRole('textbox',{name:'Search projects'}).fill('PhysVis');await expect(page.locator('#window-explorer').getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();await expect(page.locator('#window-explorer').getByRole('heading',{name:'Personal homepage'})).toHaveCount(0);
 await page.getByRole('button',{name:'Maximize Projects'}).click();await expect(page.locator('#window-explorer')).toHaveClass(/maximized/);await page.getByRole('button',{name:'Restore Projects'}).click();await page.getByRole('button',{name:'Minimize Projects'}).click();await expect(page.locator('#window-explorer')).toBeHidden();await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await expect(page.getByRole('textbox',{name:'Search projects'})).toHaveValue('PhysVis');
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();await page.getByRole('textbox',{name:'Terminal command'}).fill('open notebook');await page.getByRole('textbox',{name:'Terminal command'}).press('Enter');await expect(page.getByRole('heading',{name:'A workspace, not a monolith'})).toBeVisible();
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();await page.getByRole('button',{name:'Light',exact:true}).click();await expect(page.locator('.os')).toHaveClass(/theme-light/);await page.reload();await expect(page.locator('.os')).toHaveClass(/theme-light/);
});
test('deep link, link-first preview and close',async({page})=>{let requests=0;await page.route('https://zhangjszs.github.io/physical-modelvis/**',r=>{requests++;return r.abort()});await page.goto('/?open=physvis');await expect(page.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/');await expect(page.locator('iframe')).toHaveCount(0);expect(requests).toBe(0);await page.getByRole('button',{name:'Close PhysVis'}).click();await expect(page.locator('#window-physvis')).toHaveCount(0);});
test('mobile single-window mode',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('.os')).toHaveClass(/mobile/);await page.getByRole('button',{name:'Launch Projects',exact:true}).click();await expect(page.locator('#window-workbench')).toBeHidden();await expect(page.locator('#window-explorer')).toBeVisible();await page.getByRole('button',{name:'Close Projects'}).click();await expect(page.locator('#window-workbench')).toBeVisible();});

for(const width of [320,390])test('mobile dock keeps the launcher reachable with overflowing pins at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.addInitScript(()=>localStorage.setItem('lab-os-dock-pins',JSON.stringify(['workbench','explorer','physvis','notebook','terminal','settings','graph','mission','journey','files'])));
 await page.goto('/');
 const dock=page.getByRole('navigation',{name:'Application dock'});
 const launcher=dock.getByRole('button',{name:'Show applications'});
 const position=await launcher.boundingBox();
 expect(position).not.toBeNull();
 expect(position!.x).toBeGreaterThanOrEqual(0);
 expect(position!.x+position!.width).toBeLessThanOrEqual(width);
 const appStrip=dock.locator('.dock-apps');
 const scroll=await appStrip.evaluate(el=>{el.scrollLeft=el.scrollWidth;return el.scrollLeft;});
 expect(scroll).toBeGreaterThan(0);
 expect(await launcher.boundingBox()).toEqual(position);
 await expect(dock.getByRole('button',{name:'Launch Files',exact:true})).toBeInViewport();
 await launcher.click();
 await expect(page.getByRole('region',{name:'Application launcher'})).toBeVisible();
 await page.keyboard.press('Escape');
 await dock.getByRole('button',{name:'Launch Files',exact:true}).click();
 await expect(page.locator('#window-files')).toBeVisible();
 await expect(page.locator('#window-workbench')).toBeHidden();
});

test('Yaru default, personal links, settings popover, persistence and launcher',async({page})=>{
 await page.goto('/');
 const os=page.locator('.os');
 await expect(os).toHaveClass(/theme-light/);
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 await page.getByRole('button',{name:'Contact & links',exact:true}).click();
 await expect(page.getByRole('link',{name:'GitHub profile'})).toHaveAttribute('href','https://github.com/zhangjszs');
 await expect(page.getByRole('link',{name:/^Personal homepage / })).toHaveAttribute('href','https://zhangjszs.github.io/');
 const lab=page.getByRole('link',{name:/^Return to HUAT Win7 Lab / });
 await expect(lab).toHaveAttribute('href','https://huat-kerwin-labwork.pages.dev/');
 await expect(lab).toHaveAttribute('target','_blank');
 await expect(lab).toHaveAttribute('rel','noopener noreferrer');
 await page.getByRole('button',{name:'Close Contacts',exact:true}).click();
 await expect(os).toHaveCSS('color','rgb(46, 46, 46)');
 await expect(page.locator('.window.focused')).toHaveCSS('background-color','rgb(250, 250, 250)');
 await expect(page.locator('.dock')).toHaveCSS('background-color','rgb(29, 29, 29)');
 await expect(page.locator('.topbar')).toHaveCSS('height','32px');
 const fonts=await page.evaluate(async()=>{const [ui,mono]=await Promise.all([document.fonts.load('400 14px Ubuntu'),document.fonts.load('400 14px "Ubuntu Mono"')]);return [ui.length,mono.length]});
 expect(fonts.every(n=>n>0)).toBeTruthy();
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();
 await expect(page.locator('#quick-settings')).toBeVisible();
 await page.getByRole('button',{name:'Yaru Dark',exact:true}).click();
 await expect(os).toHaveClass(/theme-dark/);
 await expect(os).toHaveCSS('color','rgb(242, 242, 242)');
 await expect(page.locator('.window.focused')).toHaveCSS('background-color','rgb(36, 36, 36)');
 await page.keyboard.press('Escape');
 await expect(page.locator('#quick-settings')).toHaveCount(0);
 await page.reload();await expect(os).toHaveClass(/theme-dark/);
 await page.keyboard.press('Control+k');await expect(page.getByRole('textbox',{name:'Search applications'})).toBeVisible();
 await page.getByRole('textbox',{name:'Search applications'}).fill('Projects');
 await page.locator('.app-grid').getByRole('button',{name:/Projects/}).click();
 await expect(page.locator('#window-explorer')).toBeVisible();
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await page.getByRole('button',{name:'Light',exact:true}).click();
 await page.reload();await expect(os).toHaveClass(/theme-light/);
});
for(const width of [320,390])test('mobile Yaru layout '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.goto('/');
 const os=page.locator('.os');await expect(os).toHaveClass(/mobile/);
 for(const theme of ['Light','Dark']){
   await page.getByRole('button',{name:'Quick settings',exact:true}).click();
   await page.getByRole('button',{name:'Yaru '+theme,exact:true}).click();
   await page.keyboard.press('Escape');
   await expect(os).toHaveClass(new RegExp('theme-'+theme.toLowerCase()));
   await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
   const dimensions=await page.locator('#window-workbench .window-content').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
   expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client+1);
   const bar=await page.locator('.clock').boundingBox(),left=await page.locator('.activities').boundingBox(),right=await page.locator('.quick-settings-trigger').boundingBox();
   expect(bar!.x).toBeGreaterThanOrEqual(left!.x+left!.width);expect(bar!.x+bar!.width).toBeLessThanOrEqual(right!.x);
 }
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-workbench')).toBeHidden();
 await page.getByRole('button',{name:'Close Projects'}).click();
 await expect(page.locator('#window-workbench')).toBeVisible();
});

for(const width of [1440,390,320])test('Suru icons and opaque dock in both themes at '+width,async({page})=>{
 await page.setViewportSize({width,height:width===1440?900:844});
 await page.goto('/');
 const os=page.locator('.os'),dock=page.getByRole('navigation',{name:'Application dock'});
 const trigger=page.getByRole('button',{name:'Quick settings',exact:true});
 const names=['grid','folder','flask','note','terminal','settings','contacts','calculator','texteditor','systemmonitor','clocks','imageviewer','documentviewer','softwarecenter','notifications','engineeringcalc','codeeditor','globe','graph','mission','journey','files','assistant','playground','huatlab','perception','engineeringlab','robotics','guidance','analytics'];
 for(const theme of ['Light','Dark']){
   await trigger.click();
   await page.getByRole('button',{name:'Yaru '+theme,exact:true}).click();
   await page.keyboard.press('Escape');
   await expect(os).toHaveClass(new RegExp('theme-'+theme.toLowerCase()));
   await expect(trigger.locator('svg')).toHaveCount(2);
   await expect(trigger.locator('[data-symbolic-icon="'+(theme==='Light'?'sun':'moon')+'"]')).toHaveCount(1);
   await expect(trigger.locator('[data-symbolic-icon="chevron"]')).toHaveCount(1);
   await expect(trigger.locator('svg').first()).toHaveCSS('width','16px');
   await expect(trigger.locator('svg').last()).toHaveCSS('height','16px');
   await expect(trigger).toHaveCSS('color','rgb(255, 255, 255)');
   await expect(dock).toHaveCSS('background-color','rgb(29, 29, 29)');
   await expect(dock).toHaveCSS('opacity','1');
   const dockIcons=dock.locator('img[data-app-icon]');
   await expect(dockIcons).toHaveCount(6);
   for(let i=0;i<6;i++)await expect(dockIcons.nth(i)).toHaveAttribute('data-app-icon',names[i]);
   await expect(dock.locator('.dock-button.active')).toHaveCSS('background-color','rgb(65, 65, 65)');
   expect(await dock.locator('.dock-button.active').evaluate(el=>getComputedStyle(el,'::before').backgroundColor)).toBe('rgb(233, 84, 32)');
   await expect(page.locator('#window-workbench .window-title img')).toHaveAttribute('data-app-icon','grid');
   await expect(page.getByRole('button',{name:'Show applications'}).locator('[data-symbolic-icon="grid"][data-yaru-symbolic]')).toHaveCount(1);
   await page.getByRole('button',{name:'Show applications'}).click();
   const launcher=page.getByRole('region',{name:'Application launcher'});
   const icons=launcher.locator('[data-app-icon]');
   await expect(icons).toHaveCount(names.length);
   for(let i=0;i<names.length;i++)await expect(icons.nth(i)).toHaveAttribute('data-app-icon',names[i]);
   await expect(launcher.locator('svg[data-inline-project-icon]')).toHaveCount(3);
   const dimensions=await page.locator('.dock [data-app-icon],.app-grid [data-app-icon],.window-title [data-app-icon]').evaluateAll(async nodes=>Promise.all(nodes.map(async node=>{
     const img=node instanceof HTMLImageElement?node:null;if(img)await img.decode();
     const b=node.getBoundingClientRect(),parent=node.parentElement!.getBoundingClientRect();
     const inline=node instanceof SVGSVGElement&&node.getAttribute('viewBox')==='0 0 96 96'&&node.querySelectorAll('rect,path').length>0&&!node.querySelector('image,use');
     return {square:Math.abs(b.width-b.height)<1,positive:b.width>0,inside:b.left>=parent.left-1&&b.right<=parent.right+1&&b.top>=parent.top-1&&b.bottom<=parent.bottom+1,loaded:img?img.naturalWidth===96&&img.naturalHeight===96:inline,local:img?img.src.startsWith('data:image/webp')||new URL(img.src).origin===location.origin:inline};
   })));
   expect(dimensions.every(x=>x.square&&x.positive&&x.inside&&x.loaded&&x.local)).toBeTruthy();
   await expect(trigger.locator('[data-yaru-symbolic]')).toHaveCount(2);
   const masks=await trigger.locator('[data-yaru-symbolic]').evaluateAll(async nodes=>Promise.all(nodes.map(async node=>{
     const mask=getComputedStyle(node).maskImage;
     if(!mask.startsWith('url('))return false;
     const url=mask.slice(4,-1).replace(/^["']|["']$/g,'');
     const img=new Image();img.src=url;await img.decode();return img.naturalWidth>0;
   })));
   expect(masks.every(Boolean)).toBeTruthy();
   const positions=await trigger.locator('svg').evaluateAll(nodes=>nodes.map(svg=>({x:svg.getBoundingClientRect().x,y:svg.getBoundingClientRect().y,w:svg.getBoundingClientRect().width})));
   expect(Math.abs(positions[0].y-positions[1].y)).toBeLessThanOrEqual(1);
   expect(positions[0].x+positions[0].w).toBeLessThan(positions[1].x);
   await page.keyboard.press('Escape');
 }
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-explorer .window-title img')).toHaveAttribute('data-app-icon','folder');
 await expect(page).toHaveURL(/open=explorer/);
});

test('V0.2 registry search and keyboard launch',async({page})=>{
 await page.goto('/');await expect(page.locator('#window-workbench')).toBeFocused();await page.keyboard.press('Control+k');
 const input=page.getByRole('textbox',{name:'Search applications'});
 await input.fill('three.js');await expect(page.locator('.launcher-projects').getByRole('button',{name:/PhysVis/})).toBeVisible();
 await input.fill('no-match-123');await expect(page.getByText('No matching applications or projects.')).toBeVisible();
 await input.fill('notebook');await input.press('Enter');
 await expect(page.locator('#window-notebook')).toBeVisible();await expect(page).toHaveURL(/open=notebook/);
 await expect(page.locator('.launcher-panel')).toHaveCount(0);
});
test('V0.2 wallpaper, terminal commands and session history',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await page.getByRole('button',{name:'Wallpaper Dune',exact:true}).click();
 await expect(page.locator('.wallpaper')).toHaveAttribute('data-wallpaper','dune');
 await page.reload();await expect(page.locator('.wallpaper')).toHaveAttribute('data-wallpaper','dune');
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 const cmd=page.getByRole('textbox',{name:'Terminal command'});
 await cmd.fill('theme dark');await cmd.press('Enter');await expect(page.locator('.os')).toHaveClass(/theme-dark/);
 await cmd.fill('wallpaper aubergine');await cmd.press('Enter');await expect(page.locator('.wallpaper')).toHaveAttribute('data-wallpaper','aubergine');
 await cmd.fill('draft');await cmd.press('ArrowUp');await expect(cmd).toHaveValue('wallpaper aubergine');
 await cmd.press('ArrowUp');await expect(cmd).toHaveValue('theme dark');await cmd.press('ArrowDown');await cmd.press('ArrowDown');await expect(cmd).toHaveValue('draft');
 await page.getByRole('button',{name:'Close Terminal'}).click();await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 await cmd.press('ArrowUp');await expect(cmd).toHaveValue('');
});
test('V0.2 opt-in desktop layout, deep link priority and mobile protection',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 const remember=page.getByRole('checkbox',{name:'Remember window layout'});
 await expect(remember).not.toBeChecked();await remember.check();
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await page.getByRole('button',{name:'Maximize Projects'}).click();
 await page.reload();await expect(page.locator('#window-explorer')).toHaveClass(/maximized/);
 await expect(page.locator('#window-workbench')).toHaveCount(1);
 await page.goto('/?open=notebook');await expect(page.locator('#window-notebook')).toHaveClass(/focused/);
 await expect(page.locator('#window-explorer')).toHaveClass(/maximized/);
 const saved=await page.evaluate(()=>localStorage.getItem('lab-os-layout-v1'));
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-notebook')).toBeHidden();
 expect(await page.evaluate(()=>localStorage.getItem('lab-os-layout-v1'))).toBe(saved);
 await page.setViewportSize({width:1440,height:900});await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await remember.uncheck();expect(await page.evaluate(()=>localStorage.getItem('lab-os-layout-v1'))).toBeNull();
 await page.goto('/');await expect(page.locator('#window-workbench')).toHaveClass(/focused/);await expect(page.locator('#window-explorer')).toHaveCount(0);
});

test('V0.3 same-origin PhysVis preview, no iframe or remote request, mobile and themes',async({page})=>{
 let demoRequests=0;
 await page.route('https://zhangjszs.github.io/physical-modelvis/**',route=>{demoRequests++;return route.abort()});
 await page.route('https://zhangjszs.github.io/kerwin-lab-os/**',async route=>{
  const url=new URL(route.request().url());
  const local='http://127.0.0.1:4173/'+url.pathname.slice('/kerwin-lab-os/'.length)+url.search;
  await route.fulfill({response:await page.request.get(local)});
 });
 await page.goto('https://zhangjszs.github.io/kerwin-lab-os/?open=physvis');
 const preview=page.locator('#window-physvis .project-preview');
 await expect(preview.getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();
 await expect(preview.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/');
 await expect(preview.getByRole('link',{name:'Open online demo'})).toHaveAttribute('target','_blank');
 await expect(preview.getByRole('img')).toBeVisible();
 expect(await preview.getByRole('img').evaluate(async el=>{const image=el as HTMLImageElement;await image.decode();return image.naturalWidth})).toBe(1440);
 await expect(page.locator('iframe')).toHaveCount(0);await expect(preview.getByRole('button',{name:/Retry|Try inline/})).toHaveCount(0);
 expect(demoRequests).toBe(0);
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Quick settings',exact:true}).click();await page.getByRole('button',{name:'Yaru Dark',exact:true}).click();await page.keyboard.press('Escape');
 await expect(page.locator('.os')).toHaveClass(/theme-dark/);
 await expect(preview.getByRole('link',{name:'Open online demo'})).toBeVisible();
 const bounds=await page.locator('#window-physvis .window-content').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
 expect(bounds.scroll).toBeLessThanOrEqual(bounds.client+1);
 await page.getByRole('button',{name:'Close PhysVis'}).click();await expect(preview).toHaveCount(0);
});
test('V0.3 opt-in is required even when local OS origin differs from demo',async({page})=>{
 let requests=0;await page.route('https://zhangjszs.github.io/physical-modelvis/**',r=>{requests++;return r.abort()});
 await page.goto('/?open=physvis');await expect(page.locator('#window-physvis .project-preview')).toBeVisible();await expect(page.locator('iframe')).toHaveCount(0);await expect(page.getByRole('button',{name:'Try inline again'})).toHaveCount(0);expect(requests).toBe(0);
});
test('V0.3 project details, source-only link and searchable MDX library',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 const search=page.getByRole('textbox',{name:'Search projects'});await search.fill('ROS2-LTS-Final');
 await page.getByRole('button',{name:'Details for ROS2-LTS-Final'}).click();
 await expect(page.getByRole('link',{name:'View GitHub source'})).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
 await expect(page.getByRole('link',{name:'Read project introduction'})).toHaveAttribute('href','https://zhangjszs.github.io/projects/ros2-lts-final/');
 await expect(page.locator('.architecture-flow li')).toHaveCount(0);
 await page.getByRole('button',{name:'All results'}).click();await expect(search).toHaveValue('ROS2-LTS-Final');
 await page.getByRole('button',{name:'Launch Notebook',exact:true}).click();
 await page.getByRole('textbox',{name:'Search notes'}).fill('Three.js');await expect(page.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
 await page.getByRole('textbox',{name:'Search notes'}).fill('not-found-123');await expect(page.getByText('No matching notes.')).toBeVisible();
 await page.getByRole('textbox',{name:'Search notes'}).fill('');await page.getByRole('combobox',{name:'Note category'}).selectOption('Robotics');
 await expect(page.getByRole('heading',{name:'Reproducible robotics validation'})).toBeVisible();
});

test('Workbench limits its hero to two launch actions and keeps the app launcher',async({page})=>{
 await page.goto('/');
 const hero=page.locator('#window-workbench .hero-actions');
 await expect(hero.getByRole('button')).toHaveCount(2);
 await expect(hero.getByRole('button',{name:'Open Engineering Lab'})).toBeVisible();
 await expect(page.locator('#window-workbench').locator('.workbench-quick-links').getByRole('button',{name:'Try the driving demo',exact:true})).toBeVisible();
 await hero.getByRole('button',{name:'Browse projects'}).click();
 await expect(page.locator('#window-explorer')).toBeVisible();
 await page.getByRole('button',{name:'Show applications'}).click();
 await expect(page.locator('.app-grid').getByRole('button',{name:/Notebook/})).toBeVisible();
});
const introductions:Record<string,string>={
 'PhysVis':'https://zhangjszs.github.io/projects/physvis/',
 'Personal homepage':'https://zhangjszs.github.io/projects/',
 'Guidance Astro':'https://huat-fsac.eu.org/docs-center/',
 'Weibo Sentiment Analysis':'https://zhangjszs.github.io/projects/weibo-sentiment-analysis/',
 'ROS2-LTS-Final':'https://zhangjszs.github.io/projects/ros2-lts-final/'
};
const showcaseCases=[
 ['PhysVis','live-web','https://zhangjszs.github.io/physical-modelvis/','zhangjszs/physical-modelvis'],
 ['Personal homepage','live-web','https://zhangjszs.github.io/','zhangjszs/zhangjszs.github.io'],
 ['Guidance Astro','live-web','https://huat-fsac.eu.org/','HUAT-FSAC/Guidance-Astro'],
 ['Weibo Sentiment Analysis','data-report',null,'zhangjszs/-weibo-sentiment-analysis'],
 ['ROS2-LTS-Final','engineering-case',null,'zhangjszs/ROS2-LTS-Final']
] as const;
for(const width of [1440,390])test('showcase links, evidence, contrast and layout in both themes at '+width,async({page})=>{
 test.setTimeout(60000);
 await page.setViewportSize({width,height:width===1440?900:844});await page.goto('/?open=explorer');
 const explorer=page.locator('#window-explorer');
 for(const theme of ['Light','Dark']){
  await page.getByRole('button',{name:'Quick settings',exact:true}).click();await page.getByRole('button',{name:'Yaru '+theme,exact:true}).click();await page.keyboard.press('Escape');
  for(const [name,type,demo,repo] of showcaseCases){
   const search=explorer.getByRole('textbox',{name:'Search projects'});await search.fill(name);
   const entry=explorer.locator('.project-entry').filter({has:page.getByRole('heading',{name,exact:true})});
   const listLinks=entry.locator('.project-links a');
   await expect(listLinks).toHaveCount(demo?2:1);await expect(listLinks.first()).toHaveAttribute('href',demo??'https://github.com/'+repo);
   await entry.getByRole('button',{name:'Details for '+name}).click();
   const preview=explorer.locator('.project-preview');
   await expect(preview).toHaveAttribute('data-showcase-type',type);await expect(preview.getByRole('heading',{name,exact:true})).toBeVisible();
   await expect(preview.locator('.preview-highlights,.architecture-flow')).toHaveCount(0);
   await expect(preview.locator('.tags').first()).toBeVisible();
   const evidence=preview.locator('.showcase-evidence'),img=evidence.locator('img');
   if(name==='PhysVis')await expect(img).toBeVisible();
   if(await img.count())expect(await img.evaluate(async el=>{const i=el as HTMLImageElement;await i.decode();return i.naturalWidth>0})).toBeTruthy();
   const links=preview.locator('.project-links a');await expect(links).toHaveCount(demo?3:2);
   if(name==='ROS2-LTS-Final')await expect(preview.getByRole('button',{name:'Try the driving demo'})).toHaveClass(/primary/);
   else await expect(links.first()).toHaveClass(/primary/);
   await expect(links.first()).toHaveAttribute('href',demo??introductions[name]);
   await expect(links.last()).toHaveAttribute('href','https://github.com/'+repo);
   await expect(preview.getByRole('link',{name:'Read project introduction'})).toHaveAttribute('href',introductions[name]);
   for(const link of await preview.locator('a[href^="https://"]').all()){await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener noreferrer')}
   if(!demo)await expect(preview.getByRole('link',{name:'Open online demo'})).toHaveCount(0);
   if(type==='data-report')await expect(preview.getByRole('heading',{name:'Data dimensions'})).toBeVisible();
   const ratios=await links.evaluateAll(nodes=>nodes.map(node=>{const css=getComputedStyle(node);const L=(str:string)=>{const nums=str.match(/[\d.]+/g)!.slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*nums[0]+.7152*nums[1]+.0722*nums[2]};const fg=L(css.color),bg=L(css.backgroundColor);return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)}));expect(ratios.every(x=>x>=4.5)).toBeTruthy();
   const size=await explorer.locator('.explorer-main').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));expect(size.scroll).toBeLessThanOrEqual(size.client+1);
   await explorer.getByRole('button',{name:'All results'}).click();
  }
 }
});
test('project search opens engineering preview before external navigation',async({page})=>{
 await page.goto('/');await expect(page.locator('#window-workbench')).toBeFocused();await page.keyboard.press('Control+k');await page.getByRole('textbox',{name:'Search applications'}).fill('ROS2-LTS-Final');await page.locator('.launcher-projects').getByRole('button',{name:/ROS2-LTS-Final/}).click();
 await expect(page.locator('#window-explorer .project-preview')).toHaveAttribute('data-showcase-type','engineering-case');await expect(page).toHaveURL(/open=explorer/);
});

test('V0.4 Activities switches workspaces without remounting apps',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await page.getByRole('textbox',{name:'Search projects'}).fill('PhysVis');
 await page.getByRole('button',{name:'Activities',exact:true}).click();
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 await expect(overview.getByRole('button',{name:'Activate Projects'})).toBeVisible();
 await overview.getByRole('button',{name:/Workspace 2/}).click();
 await expect(page.locator('#window-explorer')).toBeHidden();
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 await expect(page.locator('#window-terminal')).toHaveAttribute('data-workspace','2');
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-explorer')).toHaveAttribute('data-workspace','1');
 await expect(page.getByRole('textbox',{name:'Search projects'})).toHaveValue('PhysVis');
 await expect(page.locator('#window-terminal')).toBeHidden();
 await expect(page.locator('#window-explorer')).toHaveCount(1);
});
test('V0.4 snap, restore, move and dock pin preferences',async({page})=>{
 await page.goto('/?open=explorer');
 const win=page.locator('#window-explorer'),dock=page.getByRole('button',{name:'Launch Projects',exact:true});
 await expect(win).toBeVisible();
 const before=await win.boundingBox();
 await dock.click({button:'right'});
 await page.getByRole('menuitem',{name:'Tile left',exact:true}).click();
 await expect(win).toHaveAttribute('data-snap','left');
 const workspace=await page.locator('.workspace').boundingBox(),tile=await win.boundingBox();
 expect(Math.abs(tile!.width-workspace!.width/2)).toBeLessThanOrEqual(1);
 await dock.click({button:'right'});await page.getByRole('menuitem',{name:'Restore floating window'}).click();
 expect((await win.boundingBox())!.width).toBe(before!.width);
 await dock.click({button:'right'});await page.getByRole('menuitem',{name:'Move to workspace 3'}).click();
 await expect(win).toHaveAttribute('data-workspace','3');
 await dock.click({button:'right'});await page.getByRole('menuitem',{name:'Unpin from Dock'}).click();
 await expect(dock).toBeVisible();
 await page.getByRole('button',{name:'Close Projects'}).click();
 await expect(dock).toHaveCount(0);
 await page.reload();await expect(dock).toHaveCount(0);
 await page.getByRole('button',{name:'Show applications'}).click();
 await page.locator('.app-grid').getByRole('button',{name:/Projects/}).click({button:'right'});
 await page.getByRole('menuitem',{name:'Pin to Dock'}).click();
 await expect(dock).toBeVisible();
});
test('V0.4 calendar and mobile overview',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await page.getByRole('button',{name:'Open calendar'}).click();
 const calendar=page.getByRole('region',{name:'Calendar'});
 await expect(calendar.locator('[aria-current=date]')).toHaveCount(1);
 await calendar.getByRole('button',{name:'Next month'}).click();
 await expect(calendar.locator('[aria-current=date]')).toHaveCount(0);
 await calendar.getByRole('button',{name:'Today'}).click();
 await expect(calendar.locator('[aria-current=date]')).toHaveCount(1);
 await page.keyboard.press('Escape');await expect(calendar).toHaveCount(0);
 await page.getByRole('button',{name:'Activities',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Activities overview'})).toBeVisible();
 await page.getByRole('button',{name:'Activate Workbench'}).click();
 await expect(page.locator('#window-workbench')).toBeVisible();
 await expect(page.getByRole('dialog',{name:'Activities overview'})).toHaveCount(0);
});

test('V0.5 project application windows preserve link-first evidence',async({page})=>{
 await page.goto('/?open=ros2');const ros=page.locator('#window-ros2');
 await expect(ros.locator('.project-preview')).toHaveAttribute('data-showcase-type','engineering-case');
 await expect(ros.getByRole('link',{name:'View GitHub source'})).toHaveAttribute('href','https://github.com/zhangjszs/ROS2-LTS-Final');
 await page.getByRole('button',{name:'Show applications'}).click();
 await page.locator('.app-grid').getByRole('button',{name:/Guidance Astro/}).click();
 const guidance=page.locator('#window-guidance');
 await expect(guidance.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://huat-fsac.eu.org/');
 await expect(page).toHaveURL(/open=guidance/);
 const dock=page.getByRole('button',{name:'Launch Guidance Astro',exact:true});
 await dock.click({button:'right'});await page.getByRole('menuitem',{name:'Pin to Dock'}).click();
 await page.getByRole('button',{name:'Close Guidance Astro'}).click();await expect(dock).toBeVisible();
 await page.reload();await expect(dock).toBeVisible();await dock.click();
 await expect(guidance.locator('.project-preview')).toBeVisible();await expect(guidance).toHaveCount(1);
 await page.goto('/?open=weibo');const data=page.locator('#window-weibo');
 await expect(data.locator('.project-preview')).toHaveAttribute('data-showcase-type','data-report');
 await expect(data.getByRole('heading',{name:'Data dimensions'})).toBeVisible();
 await expect(data.getByRole('link',{name:'Open online demo'})).toHaveCount(0);
 await expect(page.locator('iframe')).toHaveCount(0);
});
test('V0.5 mobile project applications remain usable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?open=ros2');
 await page.getByRole('button',{name:'Show applications'}).click();
 await page.locator('.app-grid').getByRole('button',{name:/Weibo Sentiment Analysis/}).click();
 await expect(page.locator('#window-weibo')).toBeVisible();await expect(page.locator('#window-ros2')).toBeHidden();
 await expect(page.locator('iframe')).toHaveCount(0);
});

test('V0.6 version surfaces all use the package manifest',async({page})=>{
 await page.goto('/');const version=JSON.parse(readFileSync('package.json','utf8')).version as string;
 await expect(page.locator('#window-workbench .app-footer')).toContainText('Kerwin Lab OS · '+version);
 await page.getByRole('button',{name:'Launch Settings',exact:true}).click();
 await expect(page.locator('#window-settings .settings-info')).toContainText('Kerwin Lab OS '+version);
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 const terminal=page.locator('#window-terminal');
 await expect(terminal.locator('.term-muted').first()).toContainText('Kerwin Lab OS '+version);
 const input=terminal.getByRole('textbox',{name:'Terminal command'});
 await input.fill('about');await input.press('Enter');
 await expect(terminal.locator('.term-output')).toContainText('Kerwin Lab OS v'+version);
});
for(const width of [1440,390])test('V0.6 empty workspace body and keyboard switch at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/');
 await expect(page.locator('#window-workbench')).toBeVisible();
 const activities=page.getByRole('button',{name:'Activities',exact:true});
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 await activities.click();
 const empty2=overview.getByRole('button',{name:/Workspace 2/});
 await expect(empty2).toContainText('Empty workspace');await empty2.getByText('Empty workspace').click();
 await expect(overview).toHaveCount(0);await expect(page.locator('#window-workbench')).toBeHidden();
 await page.getByRole('button',{name:'Launch Terminal',exact:true}).click();
 await expect(page.locator('#window-terminal')).toHaveAttribute('data-workspace','2');
 await activities.click();const empty3=overview.getByRole('button',{name:/Workspace 3/});
 await empty3.focus();await empty3.press('Enter');
 await expect(overview).toHaveCount(0);await expect(page.locator('#window-terminal')).toBeHidden();
 await activities.click();await overview.getByRole('button',{name:'Activate Workbench'}).click();
 await expect(page.locator('#window-workbench')).toBeVisible();
 await expect(page.locator('#window-workbench')).toHaveAttribute('data-workspace','1');
});
test('V0.6 pinned project icons stay distinct and inline after reload',async({page})=>{
 await page.goto('/?open=ros2');await expect(page.locator('#window-ros2')).toBeVisible();
 const projects=[['ROS2-LTS-Final','robotics'],['Guidance Astro','guidance'],['Weibo Sentiment Analysis','analytics']];
 for(const [name,icon] of projects){
  await page.getByRole('button',{name:'Show applications'}).click();
  const item=page.locator('.app-grid').getByRole('button',{name:new RegExp(name)});
  await expect(item.locator('svg[data-app-icon="'+icon+'"]')).toBeVisible();
  await item.click({button:'right'});await page.getByRole('menuitem',{name:'Pin to Dock'}).click();
  await page.keyboard.press('Escape');
 }
 await page.reload();
 for(const [name,icon] of projects){
  const dock=page.getByRole('button',{name:'Launch '+name,exact:true});
  await expect(dock.locator('svg[data-app-icon="'+icon+'"][data-inline-project-icon]')).toBeVisible();
  await expect(dock.locator('img')).toHaveCount(0);
 }
});

test('V1.0 static share metadata and restrictive CSP survive direct links',async({page,request})=>{
 for(const route of ['/','/?open=physvis','/?open=ros2','/?open=notebook']){
  const res=await request.get(route);expect(res.ok()).toBeTruthy();
  const html=await res.text();expect(html).toContain('Kerwin Lab OS — Engineering Workspace');
  expect(html).toContain('property="og:image" content="https://zhangjszs.github.io/kerwin-lab-os/social/og-cover.png');
  expect(html).toContain('name="twitter:card" content="summary_large_image"');
  expect(html).toContain("frame-src 'none'");expect(html).toContain("script-src 'self'");
 }
 await page.goto('/?open=physvis');await expect(page.locator('#window-physvis .project-preview')).toBeVisible();
 await expect(page.locator('iframe')).toHaveCount(0);
 await expect(page.locator('link[rel=icon]')).toHaveAttribute('href',/favicon\.svg/);
 const links=await page.locator('a[href^="https://"]').evaluateAll(nodes=>nodes.every(a=>a.getAttribute('target')==='_blank'&&a.getAttribute('rel')?.split(/\s+/).includes('noopener')&&a.getAttribute('rel')?.split(/\s+/).includes('noreferrer')));
 expect(links).toBeTruthy();
});
test('V1.0 generated screenshots are real PNG assets tied to the manifest',async({request})=>{
 const meta=await request.get('/release.json');expect(meta.ok()).toBeTruthy();
 const manifest=await meta.json();const version=JSON.parse(readFileSync('package.json','utf8')).version;
 expect(manifest.version).toBe(version);
 for(const [path,w,h] of [['social/yaru-light.png',1440,900],['social/yaru-dark.png',1440,900],['social/og-cover.png',1200,630]] as const){
  const res=await request.get('/'+path);expect(res.ok()).toBeTruthy();const data=await res.body();
  expect(data.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');expect(data.readUInt32BE(16)).toBe(w);expect(data.readUInt32BE(20)).toBe(h);
  expect(manifest.files[path].sha256).toMatch(/^[a-f0-9]{64}$/);
 }
});

 test('language switches existing windows and project search; persists on reload',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 const toggle=page.getByRole('combobox',{name:'Language / 语言',exact:true});
 await toggle.selectOption('zh-CN');await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');await expect(page.getByRole('heading',{name:'你好，我是 Kerwin。'})).toBeVisible();
 await page.getByRole('button',{name:'打开项目',exact:true}).click();await page.getByRole('textbox',{name:'搜索项目'}).fill('微博舆情');await expect(page.locator('#window-explorer').getByRole('heading',{name:'微博舆情分析'})).toBeVisible();
 await page.getByRole('button',{name:'打开笔记本',exact:true}).click();await expect(page.getByRole('heading',{name:'工作台，而非单体系统'})).toBeVisible();
 await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');await expect(page.getByRole('heading',{name:'工作台，而非单体系统'})).toBeVisible();await toggle.selectOption('en');await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.getByRole('heading',{name:'A workspace, not a monolith'})).toBeVisible();
 });

 test.describe('Chinese browser locale',()=>{
 test.use({locale:'zh-CN'});
 test('starts localized and honors explicit English preference on reload',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'你好，我是 Kerwin。'})).toBeVisible();
 await page.getByRole('combobox',{name:'Language / 语言',exact:true}).selectOption('en');await page.reload();await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 });
 });

 test('all supported languages render native headings and retain window identity',async({page})=>{
 await page.goto('/');const menu=page.getByRole('combobox',{name:'Language / 语言',exact:true});
 await expect(menu.locator('option')).toHaveCount(10);
 const greetings=[['zh-TW','你好，我是 Kerwin。'],['ja','こんにちは、Kerwin です。'],['ko','안녕하세요, Kerwin입니다.'],['de','Hallo, ich bin Kerwin.'],['fr','Bonjour, je suis Kerwin.'],['es','Hola, soy Kerwin.'],['ru','Привет, я Kerwin.'],['en',"Hi, I'm Kerwin."]] as const;
 for(const [locale,greeting] of greetings){await menu.selectOption(locale);await expect(page.locator('html')).toHaveAttribute('lang',locale);await expect(page.locator('#window-workbench').getByRole('heading',{name:greeting,exact:true})).toBeVisible();await expect(page.locator('#window-workbench')).toHaveCount(1)}
 await page.getByRole('button',{name:'Launch Notebook',exact:true}).click();await menu.selectOption('ja');await expect(page.getByRole('heading',{name:'モノリスではなくワークスペース'})).toBeVisible();
 await menu.selectOption('fr');await expect(page.getByRole('heading',{name:'Un espace de travail, pas un monolithe'})).toBeVisible();
 await menu.selectOption('system');await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.getByRole('heading',{name:'A workspace, not a monolith'})).toBeVisible();
 });
 test.describe('Japanese browser locale',()=>{
 test.use({locale:'ja-JP'});
 test('follows system by default and persists explicit choice',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'こんにちは、Kerwin です。'})).toBeVisible();
 const menu=page.getByRole('combobox',{name:'Language / 语言',exact:true});await menu.selectOption('de');await expect(page.locator('html')).toHaveAttribute('lang','de');await page.reload();await expect(page.getByRole('heading',{name:'Hallo, ich bin Kerwin.'})).toBeVisible();await menu.selectOption('system');await expect(page.locator('html')).toHaveAttribute('lang','ja');
 });
 });

for(const width of [1440,390])test('Activities manages keyboard focus and empty workspaces at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/?open=workbench');
 const window=page.locator('#window-workbench');
 await expect(window).toBeFocused();
 const activities=page.getByRole('button',{name:'Activities',exact:true});
 const overview=page.getByRole('dialog',{name:'Activities overview'});
 await page.keyboard.press('Control+Alt+o');
 await expect(overview.getByRole('button',{name:'Close Activities'})).toBeFocused();
 await expect(page.locator('.desktop')).toHaveAttribute('inert','');
 await page.keyboard.press('Shift+Tab');
 const applications=overview.getByRole('button',{name:'Applications'});
 await expect(applications).toBeFocused();
 await page.keyboard.press('Shift+Tab');
 await expect(overview.getByRole('button',{name:/Workspace 3/})).toBeFocused();
 await page.keyboard.press('Tab');
 await expect(applications).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(overview).toHaveCount(0);
 await expect(window).toBeFocused();
 await activities.click();
 await overview.getByRole('button',{name:/Workspace 2/}).click();
 await expect(activities).toBeFocused();
 await expect(activities).toHaveAttribute('aria-expanded','false');
 await expect(window).toBeHidden();
 await activities.press('Enter');
 await overview.getByRole('button',{name:'Activate Workbench'}).click();
 await expect(window).toBeFocused();
});
