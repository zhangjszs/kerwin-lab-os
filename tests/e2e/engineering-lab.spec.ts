import {test,expect} from '@playwright/test';
test('Engineering Lab displays archived source-pinned comparison, geometry and real experiment links',async({page})=>{
 await page.goto('/?open=engineeringlab');
 const lab=page.locator('#window-engineeringlab');
 await expect(lab.getByRole('heading',{name:'Engineering Lab'})).toBeVisible();
 await expect(lab.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/');
 const row=lab.locator('[data-metric="best_valid_lap_time_s"]');
 await expect(row.locator('td')).toHaveText(['15.02','19.16','+4.14']);
 await expect(lab.locator('[data-metric="collision_events"] td')).toHaveText(['15','8','-7']);
 await expect(lab.getByRole('link',{name:'Baseline JSON'})).toHaveAttribute('href',/24bb439805222c1357a3bb31e0f75c307e6fbccd\/benchmarks\/baseline\/trackdrive\.trackdrive-loop\.v1\.json$/);
 await expect(lab.getByText('Published simulator baseline and profiler records; not field measurements.')).toBeVisible();
 await lab.getByRole('button',{name:'Track geometry',exact:true}).click();
 await expect(lab.locator('[data-track-cone]')).toHaveCount(250);
 await expect(lab.getByRole('img',{name:'Archived simulated cone layout'})).toBeVisible();
 const legend=lab.locator('.lab-cone-legend');
 await expect(legend.locator('li')).toHaveCount(3);
 for(const [key,label,color] of [['left','Left boundary (type 0)','#5c97db'],['right','Right boundary (type 1)','#e0a82e'],['marker','Marker cones (types 2 / 3: large yellow / red)','#9c77c5']]){
  const item=legend.locator('[data-cone-legend="'+key+'"]');
  await expect(item).toHaveText(label);await expect(item.locator('circle')).toHaveAttribute('fill',color);
 }
 const clearance=await lab.locator('.lab-track > svg').evaluate(svg=>{
  const cones=Array.from(svg.querySelectorAll<SVGCircleElement>('[data-track-cone]'));
  const bottom=Math.max(...cones.map(cone=>{const b=cone.getBBox();return b.y+b.height}));
  const scale=svg.querySelector<SVGGElement>('[data-track-scale]')!.getBBox();
  const box=(svg as SVGSVGElement).viewBox.baseVal;
  return {gap:scale.y-bottom,bottom:box.y+box.height-(scale.y+scale.height)};
 });
 expect(clearance.gap).toBeGreaterThan(8);expect(clearance.bottom).toBeGreaterThan(8);
 await lab.getByRole('button',{name:/A\* path planning/}).click();
 await expect(page.locator('#window-playground [data-metric="path"]')).toHaveText('13');
 await expect(page).toHaveURL(/experiment=astar/);
 await expect(lab).toBeVisible();await expect(page.locator('iframe')).toHaveCount(0);
});
test('Engineering Lab mobile layout exposes evidence and links to registered benchmark node',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/?open=engineeringlab');
 const lab=page.locator('#window-engineeringlab');await expect(lab.getByRole('heading',{name:'Engineering Lab'})).toBeVisible();
 const scroll=lab.locator('.lab-table-scroll');await expect(scroll).toBeVisible();
 const dimensions=await scroll.evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth}));expect(dimensions.scroll).toBeGreaterThanOrEqual(dimensions.width);
 await lab.locator('[aria-labelledby="lab-benchmark-heading"]').getByRole('button',{name:'Knowledge Graph'}).click();
 const graph=page.locator('#window-graph');await expect(graph.locator('.graph-inspector h3').first()).toHaveText('Trackdrive benchmark records');
 await expect(page).toHaveURL(/node=resource%3Atrackdrive-benchmarks/);await expect(lab).toBeHidden();await expect(page.locator('iframe')).toHaveCount(0);
});
