import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const projects=JSON.parse(readFileSync(new URL('../../src/registry/projects.json',import.meta.url),'utf8')) as {id:string;demoUrl?:string}[];
test('Playground renders computed paths, unreachable state and navigates shared evidence',async({page})=>{
 await page.goto('/?open=playground&experiment=astar');
 const app=page.locator('#window-playground');
 await expect(app.getByRole('heading',{name:'A* path planning'})).toBeVisible();
 const physvis=projects.find(p=>p.id==='physvis')!;
 await expect(app.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href',physvis.demoUrl!);
 await expect(app.locator('[data-metric="path"]')).toHaveText('13');
 await app.getByRole('combobox',{name:'Algorithm'}).selectOption('uniform');
 await expect(app.locator('[data-metric="path"]')).toHaveText('13');
 await app.getByRole('combobox',{name:'Scenario'}).selectOption('blocked');
 await expect(app.getByText('No reachable path.')).toBeVisible();await expect(app.locator('[data-computed-path]')).toHaveCount(0);
 await app.getByRole('button',{name:'Reset experiment'}).click();await expect(app.locator('[data-metric="path"]')).toHaveText('13');
 await app.getByRole('button',{name:'Knowledge Graph'}).click();await expect(page.locator('#window-graph .graph-inspector h3').first()).toHaveText('A* path planning');
 await expect(page).toHaveURL(/node=experiment%3Aastar/);
 await page.locator('#window-graph').getByRole('button',{name:'Open in OS'}).click();await expect(app.locator('[data-experiment-id="astar"]')).toBeVisible();
});
test('PID controls update numerical response; mobile and invalid deep link remain safe',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?open=playground&experiment=pid');
 const app=page.locator('#window-playground');await expect(app.getByRole('heading',{name:'PID control'})).toBeVisible();
 const prior=await app.locator('[data-metric="mae"]').textContent();
 await app.getByRole('slider',{name:'KP'}).fill('0');
 await expect(app.locator('[data-metric="mae"]')).not.toHaveText(prior??'');
 await expect(app.locator('[data-computed-response]')).toBeVisible();
 await app.getByRole('button',{name:'Reset experiment'}).click();await expect(app.locator('[data-metric="mae"]')).toHaveText(prior??'');
 await page.goto('/?open=playground&experiment=../../bad');await expect(app.getByRole('heading',{name:'A* path planning'})).toBeVisible();await expect(page.locator('iframe')).toHaveCount(0);
});

test('PID links recreate the same response and export the exact configured samples',async({page,context})=>{
 await page.setViewportSize({width:320,height:780});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('Access denied')}}});
 });
 await page.goto('/?open=playground&experiment=pid&unrelated=drop');
 const app=page.locator('#window-playground');
 await app.getByRole('slider',{name:'KP'}).fill('3.1');
 await app.getByRole('slider',{name:'KD'}).fill('0.35');
 const source=app.getByRole('textbox',{name:'PID experiment link'});
 const link=await source.inputValue();
 await app.getByRole('button',{name:'Copy experiment link'}).click();
 await expect(source).toBeFocused();
 expect(await source.evaluate((input:HTMLInputElement)=>input.selectionEnd! - input.selectionStart!)).toBe(link.length);
 const url=new URL(link);
 expect([...url.searchParams]).toEqual([['open','playground'],['experiment','pid'],['pid','v1.310.100.35.100']]);
 const response=await app.locator('[data-computed-response]').getAttribute('points');
 const other=await context.newPage();
 try{
  await other.goto(link);
  const reopened=other.locator('#window-playground');
  await expect(reopened.getByRole('slider',{name:'KP'})).toHaveValue('3.1');
  await expect(reopened.locator('[data-computed-response]')).toHaveAttribute('points',response!);
  await reopened.getByRole('button',{name:'A* path planning'}).click();
  await expect(other).not.toHaveURL(/pid=/);
 }finally{await other.close()}
 const [download]=await Promise.all([page.waitForEvent('download'),app.getByRole('button',{name:'Download result CSV'}).click()]);
 expect(download.suggestedFilename()).toBe('kerwin-pid-v1.csv');
 const rows=readFileSync((await download.path())!,'utf8').trimEnd().split('\r\n');
 expect(rows).toHaveLength(502);
 expect(rows[1]).toBe('v1,3.10,1.00,0.35,1.00,0.00,0,0,1');
 await expect(app.locator('.window-content')).toBeVisible();
 expect(await app.locator('.window-content').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
 await page.goto('/?open=playground&experiment=pid&pid=v1.999.0.0.100');
 await expect(app.getByRole('slider',{name:'KP'})).toHaveValue('2');
});
