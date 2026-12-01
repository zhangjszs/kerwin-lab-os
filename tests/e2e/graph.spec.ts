import {test,expect} from '@playwright/test';
test('graph selection, drag, zoom and precise project/note links',async({page})=>{
 await page.goto('/?open=graph&node=project%3Aphysvis');
 const graph=page.locator('#window-graph');await expect(graph.getByRole('heading',{name:'PhysVis',exact:true})).toBeVisible();
 await expect(graph.getByRole('link',{name:'Direct link'})).toHaveAttribute('href',/node=project%3Aphysvis/);
 const node=graph.locator('[data-node-id="project:physvis"]'),before=await node.getAttribute('transform'),box=await node.locator('circle').last().boundingBox();
 if(!box)throw Error('Graph node has no bounding box');
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+24,box.y+box.height/2+18,{steps:5});await page.mouse.up();await expect(node).not.toHaveAttribute('transform',before!);
 await graph.getByRole('button',{name:'Zoom in'}).click();await expect(graph.locator('[data-graph-transform]')).toHaveAttribute('transform',/scale\(1.25\)/);
 await graph.getByRole('button',{name:'Reset view'}).click();
 await graph.getByRole('button',{name:'Open in OS'}).click();
 await expect(page.locator('#window-explorer .project-preview')).toBeVisible();await expect(page).toHaveURL(/project=physvis/);
 await page.reload();await expect(page.locator('#window-explorer .project-preview')).toBeVisible();
 await page.goto('/?open=notebook&note=physics');await expect(page.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Contents'})).toBeVisible();
 await page.getByRole('combobox',{name:'Tag'}).selectOption('Three.js');
 await expect(page.getByRole('heading',{name:'Physics engine & visualization'})).toBeVisible();
});
test('graph mobile searchable list and keyboard selection',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?open=graph');
 const graph=page.locator('#window-graph');await graph.getByRole('textbox',{name:'Search graph'}).fill('LiDAR');
 await graph.getByRole('combobox',{name:'Category'}).selectOption('skill');
 const button=graph.locator('.graph-search-results button').filter({hasText:'LiDAR'});await expect(button).toHaveCount(1);
 await button.focus();await page.keyboard.press('Enter');await expect(graph.getByRole('heading',{name:'LiDAR',exact:true})).toBeVisible();
});
