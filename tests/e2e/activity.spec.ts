import {test,expect} from '@playwright/test';
const date='2026-12-01T00:00:00Z',sha='a'.repeat(40),repo='zhangjszs/physical-modelvis';
const feed=(events:unknown[])=>({status:'ok',fetchedAt:date,events});
const data={generatedAt:date,entries:[{repo,status:'ok',fetchedAt:date,release:'v1.0.0',activity:{creation:feed([{id:'repository',date}]),commit:feed([{id:sha,date,label:'Public commit'}]),release:feed([{id:'v1.0.0',date,label:'v1.0.0',prerelease:false}]),ci:feed([{id:'42',date,label:'CI',sha,state:'completed',conclusion:'success'}]),deployment:{status:'unavailable',events:[]}}}]};
test('mission and journey share snapshot, distinguish CI from deployment, filter and open project',async({page})=>{
 let fetches=0;await page.route('**/github-snapshot.json',route=>{fetches++;return route.fulfill({json:data})});
 await page.goto('/?open=mission');
 const mission=page.locator('#window-mission');await expect(mission.getByRole('heading',{name:'Mission Control'})).toBeVisible();
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.getByRole('link',{name:'CI · Success'})).toHaveAttribute('href',/actions\/runs\/42$/);
 await expect(mission.locator('[data-feed-kind="deployment"] [data-feed-status]')).toHaveText('Data unavailable');
 await mission.getByRole('button',{name:'Journey',exact:true}).click();
 const journey=page.locator('#window-journey');await journey.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await journey.getByRole('combobox',{name:'Event type'}).selectOption('ci');
 await expect(journey.getByRole('link',{name:'CI · Success'})).toBeVisible();
 await expect(journey.getByRole('link',{name:'Public commit'})).toHaveCount(0);
 await journey.getByRole('button',{name:'Open in OS'}).click();await expect(page.locator('#window-explorer .project-preview')).toBeVisible();
 expect(fetches).toBe(1);
});
test('mobile mission remains useful with unavailable snapshot',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('**/github-snapshot.json',route=>route.fulfill({status:503}));
 await page.goto('/?open=mission');
 await expect(page.locator('#window-mission').getByText('Public repository data is unavailable.')).toBeVisible();
 await expect(page.locator('.os')).toHaveClass(/mobile/);
});

test('deployment links are public GitHub pages, partial results are labeled and releases are not duplicated',async({page})=>{
 const fixture=structuredClone(data);
 const activity=fixture.entries[0].activity;
 Object.assign(activity,{deployment:{...feed([{id:'12/23',date,sha,state:'success',environment_url:'https://secret.example',url:'https://api.github.com/repos/'+repo+'/deployments/12/statuses/23'}]),partial:true}});
 activity.release=feed([{id:'v1.0.0',date,label:'v1.0.0',prerelease:false},{id:'v0.9.0',date,label:'v0.9.0',prerelease:false}]);
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:fixture}));
 await page.goto('/?open=mission');const mission=page.locator('#window-mission');
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.getByRole('link',{name:'GitHub deployment status · Success'})).toHaveAttribute('href','https://github.com/'+repo+'/deployments');
 await expect(mission.locator('[data-feed-kind="deployment"] [data-feed-status]')).toContainText('Partial results');
 await expect(mission.getByRole('link',{name:'v1.0.0',exact:true})).toHaveCount(1);
 await expect(mission.getByRole('heading',{name:'Other published releases'})).toBeVisible();
 await expect(mission.getByRole('link',{name:'v0.9.0',exact:true})).toBeVisible();
 await mission.getByRole('button',{name:'Journey',exact:true}).click();
 const journey=page.locator('#window-journey');
 await journey.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await journey.getByRole('combobox',{name:'Event type'}).selectOption('deployment');
 await expect(journey.getByRole('link',{name:'GitHub deployment status · Success'})).toHaveAttribute('href','https://github.com/'+repo+'/deployments');
});

test('Workbench requests the public snapshot only after opening activity and reuses the result',async({page})=>{
 await page.setViewportSize({width:390,height:644});
 const snapshotRequests:string[]=[];
 await page.route('**/github-snapshot.json',route=>{
  snapshotRequests.push(route.request().url());
  return route.fulfill({json:data});
 });
 await page.goto('/');
 await expect(page.getByRole('heading',{name:"Hi, I'm Kerwin."})).toBeVisible();
 const activity=page.locator('.workbench-activity');
 const section=page.getByRole('region',{name:'Recent activity'});
 await expect(activity).not.toHaveAttribute('open','');
 expect(snapshotRequests).toHaveLength(0);
 await activity.locator('summary').click();
 await expect(section.getByRole('link',{name:'Release v1.0.0'})).toBeVisible();
 await expect(section).toHaveAttribute('aria-busy','false');
 expect(snapshotRequests).toHaveLength(1);
 await page.getByRole('button',{name:'Launch Projects',exact:true}).click();
 await expect(page.locator('#window-explorer')).toBeVisible();
 await page.getByRole('button',{name:'Close Projects',exact:true}).click();
 await expect(section.getByRole('link',{name:'Release v1.0.0'})).toBeVisible();
 expect(snapshotRequests).toHaveLength(1);
});

test('Workbench activity is accessible without viewport observation',async({page})=>{
 await page.addInitScript(()=>{Reflect.deleteProperty(window,'IntersectionObserver')});
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:data}));
 await page.goto('/');
 await page.locator('.workbench-activity summary').click();
 await expect(page.getByRole('region',{name:'Recent activity'}).getByRole('link',{name:'Release v1.0.0'})).toBeVisible();
});

test('Workbench flags old repository summaries even if the generator reported success',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-03T00:00:01Z'));
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:data}));
 await page.goto('/');
 await page.locator('.workbench-activity summary').click();
 const summary=page.locator('.activity-project').filter({hasText:'PhysVis'});
 await expect(summary.getByRole('link',{name:'Release v1.0.0'})).toBeVisible();
 await expect(summary.locator('.snapshot-label')).toContainText('Cached snapshot');
});

test('malformed snapshot status cannot display cached release or CI evidence',async({page})=>{
 const row={...data.entries[0],status:['unavailable']};
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:{...data,entries:[row]}}));
 await page.goto('/?open=mission');
 const mission=page.locator('#window-mission');
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.getByText('Snapshot generated 2026-12-01.')).toBeVisible();
 await expect(mission.locator('[data-feed-kind="ci"] [data-feed-status]')).toHaveText('Data unavailable');
 await expect(mission.getByRole('link',{name:'v1.0.0',exact:true})).toHaveCount(0);
 await expect(mission.getByRole('link',{name:'CI · Success'})).toHaveCount(0);
});

test('malformed CI and deployment SHA values are not evidence even with a valid snapshot',async({page})=>{
 const fixture=structuredClone(data);
 Object.assign(fixture.entries[0].activity,{
  ci:feed([{id:'42',date,label:'CI',sha:[sha],state:'completed',conclusion:'success'}]),
  deployment:feed([{id:'12/23',date,sha:[sha],state:'success'}])
 });
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:fixture}));
 await page.goto('/?open=mission');
 const mission=page.locator('#window-mission');
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.getByRole('link',{name:'Public commit'})).toBeVisible();
 for(const kind of ['ci','deployment'])await expect(mission.locator('[data-feed-kind="'+kind+'"] [data-feed-status]')).toHaveText('Data unavailable');
 await expect(mission.getByRole('link',{name:'CI · Success'})).toHaveCount(0);
 await expect(mission.getByRole('link',{name:'GitHub deployment status · Success'})).toHaveCount(0);
});

test('Mission Control and Journey label offset timestamps with their UTC day and time',async({page})=>{
 const local='2026-12-02T01:15:00+08:00';
 const row={repo,status:'ok',fetchedAt:local,activity:{commit:{status:'ok',fetchedAt:local,events:[{id:sha,date:local,label:'Nightly update'}]}}};
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:{generatedAt:local,entries:[row]}}));
 await page.goto('/?open=mission');
 const mission=page.locator('#window-mission');
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.locator('[data-feed-kind="commit"] [data-feed-status]')).toContainText('2026-12-01 17:15 UTC');
 await expect(mission.getByText('Snapshot generated 2026-12-01.')).toBeVisible();
 await mission.getByRole('button',{name:'Journey',exact:true}).click();
 const event=page.locator('.engineering-timeline article').filter({hasText:'Nightly update'});
 await expect(event.locator('time').first()).toHaveText('2026-12-01');
});

test('an unencodable release label cannot crash a project with other activity',async({page})=>{
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 const row={...data.entries[0],release:'\ud800'};
 await page.route('**/github-snapshot.json',route=>route.fulfill({json:{...data,entries:[row]}}));
 await page.goto('/?open=mission');
 const mission=page.locator('#window-mission');
 await mission.getByRole('combobox',{name:'Project'}).selectOption('physvis');
 await expect(mission.getByRole('link',{name:'Public commit'})).toBeVisible();
 await expect(mission.getByRole('link',{name:'v1.0.0',exact:true})).toHaveCount(1);
 await expect(mission.getByText('No published release reported')).toHaveCount(0);
 expect(errors).toEqual([]);
});
