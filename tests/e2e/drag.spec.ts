import {test,expect} from '@playwright/test';

test('queued drag finishes at release coordinates and persists the final position',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('lab-os-remember-layout','true'));
 await page.goto('/?open=explorer');
 const win=page.locator('#window-explorer');
 await expect(win).toBeVisible();
 const before=await win.boundingBox();
 const x=before!.x+90,y=before!.y+18;
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.evaluate(({x,y})=>{
  window.dispatchEvent(new MouseEvent('mousemove',{clientX:x+35,clientY:y+20,buttons:1}));
  window.dispatchEvent(new MouseEvent('mouseup',{clientX:x+90,clientY:y+50}));
 },{x,y});
 await expect.poll(async()=>Math.round((await win.boundingBox())!.x)).toBe(Math.round(before!.x+90));
 await expect.poll(async()=>Math.round((await win.boundingBox())!.y)).toBe(Math.round(before!.y+50));
 await expect(page.locator('body')).not.toHaveClass(/dragging/);
 await page.reload();
 await expect.poll(async()=>Math.round((await win.boundingBox())!.x)).toBe(Math.round(before!.x+90));
 await page.mouse.up();
});

test('edge preview, drop to tile, drag off tile and blur all clean up',async({page})=>{
 await page.goto('/?open=explorer');
 const win=page.locator('#window-explorer');
 await expect(win).toBeVisible();
 const before=(await win.boundingBox())!,area=(await page.locator('.workspace').boundingBox())!;
 await page.mouse.move(before.x+90,before.y+18);
 await page.mouse.down();
 await page.mouse.move(area.x+8,area.y+100);
 await expect(page.locator('.snap-preview.left')).toBeVisible();
 await page.mouse.up();
 await expect(win).toHaveAttribute('data-snap','left');
 await expect(page.locator('.snap-preview')).toHaveCount(0);
 const tile=(await win.boundingBox())!;
 await page.mouse.move(tile.x+90,tile.y+18);
 await page.mouse.down();
 await page.mouse.move(tile.x+230,tile.y+90);
 await expect(win).not.toHaveAttribute('data-snap','left');
 expect((await win.boundingBox())!.width).toBe(before.width);
 await page.mouse.move(area.x+8,area.y+100);
 await expect(page.locator('.snap-preview.left')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await page.mouse.up();
 await expect(win).not.toHaveAttribute('data-snap','left');
 await expect(page.locator('.snap-preview')).toHaveCount(0);
 await expect(page.locator('body')).not.toHaveClass(/dragging/);
});

test('corner resize uses the last coordinates and preserves minimum dimensions',async({page})=>{
 await page.goto('/?open=explorer');
 const win=page.locator('#window-explorer'),handle=win.locator('.resize-se');
 await expect(win).toBeVisible();
 const before=(await win.boundingBox())!,corner=(await handle.boundingBox())!;
 const x=corner.x+corner.width/2,y=corner.y+corner.height/2;
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.evaluate(({x,y})=>{
  window.dispatchEvent(new MouseEvent('mousemove',{clientX:x+18,clientY:y+12,buttons:1}));
  window.dispatchEvent(new MouseEvent('mouseup',{clientX:x+80,clientY:y+54}));
 },{x,y});
 await expect.poll(async()=>Math.round((await win.boundingBox())!.width)).toBe(Math.round(before.width+80));
 await expect.poll(async()=>Math.round((await win.boundingBox())!.height)).toBe(Math.round(before.height+54));
 await page.mouse.up();
 const next=(await handle.boundingBox())!;
 await page.mouse.move(next.x+next.width/2,next.y+next.height/2);
 await page.mouse.down();
 await page.mouse.move(before.x+15,before.y+15);
 await page.mouse.up();
 await expect.poll(async()=>Math.round((await win.boundingBox())!.width)).toBe(340);
 await expect.poll(async()=>Math.round((await win.boundingBox())!.height)).toBe(240);
 await expect(page.locator('.snap-preview')).toHaveCount(0);
});
