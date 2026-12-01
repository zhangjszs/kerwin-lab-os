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
