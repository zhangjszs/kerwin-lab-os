import {test,expect,type Page} from '@playwright/test';
import {build} from 'vite';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const host='https://host.lab-os.test',app='https://app.lab-os.test',foreign='https://foreign.lab-os.test';
let bundle:string,sdk:string;
const html='<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/host.js"></script>';
const childHTML='<!doctype html><meta charset="utf-8"><button id="ready">Ready</button><button id="wrong-version">Wrong version</button><button id="unknown">Unknown type</button><output id="theme">none</output><output id="visibility">none</output><script type="module" src="/app.js"></script>';
const childJS=`import {connectLabOS} from './bridge-v1.mjs';
const host='https://host.lab-os.test';
const bridge=connectLabOS({hostOrigin:host,onTheme:theme=>document.querySelector('#theme').textContent=theme,onVisibility:state=>document.querySelector('#visibility').textContent=JSON.stringify(state)});
document.querySelector('#ready').addEventListener('click',()=>bridge.ready());
document.querySelector('#wrong-version').addEventListener('click',()=>parent.postMessage({type:'APP_READY',version:2},host));
document.querySelector('#unknown').addEventListener('click',()=>parent.postMessage({type:'EXECUTE',version:1},host));
window.addEventListener('pagehide',()=>bridge.dispose());`;
test.beforeAll(async()=>{
 // Bundle the actual production EmbeddedFrame component; never modify the production CSP or dist.
 const output=await build({
  configFile:false,
  publicDir:false,
  logLevel:'silent',
  esbuild:{jsx:'automatic'},
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{
   write:false,
   minify:false,
   modulePreload:false,
   rollupOptions:{
    input:fileURLToPath(new URL('../fixtures/embed-host.tsx',import.meta.url)),
    output:{format:'es',inlineDynamicImports:true}
   }
  }
 });
 const groups=Array.isArray(output)?output:[output];
 const chunks=groups.flatMap(group=>'output' in group?group.output:[]).filter(chunk=>chunk.type==='chunk');
 if(chunks.length!==1||chunks[0].type!=='chunk')throw Error('Expected a single test-only bundle');
 bundle=chunks[0].code;sdk=await readFile(new URL('../../public/sdk/bridge-v1.mjs',import.meta.url),'utf8');
});
async function fixture(page:Page,sameOrigin=false,failLoad=false){
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
 await page.route(host+'/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/host.js')return route.fulfill({contentType:'text/javascript',body:bundle});
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',headers:{'content-security-policy':"default-src 'none'; script-src 'self'; frame-src "+app+" "+foreign+"; base-uri 'none'; form-action 'none'"},body:html});
  return route.fulfill({status:404,body:''});
 });
 for(const origin of [app,foreign])await page.route(origin+'/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/bridge-v1.mjs')return route.fulfill({contentType:'text/javascript',body:sdk});
  if(url.pathname==='/app.js')return route.fulfill({contentType:'text/javascript',body:childJS});
  if(failLoad&&url.pathname==='/experiment')return route.fulfill({status:503,contentType:'text/html',body:'Service unavailable'});
  if(['/experiment','/sibling','/'].includes(url.pathname))return route.fulfill({contentType:'text/html',headers:{'content-security-policy':"default-src 'none'; script-src 'self'; frame-ancestors "+host},body:childHTML});
  return route.fulfill({status:404,body:''});
 });
 await page.goto(host+'/'+(sameOrigin?'?same-origin=1':''));
 if(sameOrigin)return;
 try{await expect(page.locator('.embed-bar [role="status"]')).toHaveText('Frame loaded · awaiting bridge')}catch(error){console.error('Fixture browser diagnostics:',JSON.stringify({errors,html:(await page.content()).slice(0,3000)}));throw error}
}
test('actual cross-origin iframe handshake, exact sender, theme, visibility, navigation, retry and close',async({page})=>{
 await fixture(page);
 const iframe=page.locator('.embed-body iframe'),frame=page.frameLocator('.embed-body iframe'),status=page.locator('.embed-bar [role="status"]');
 await expect(iframe).toHaveAttribute('sandbox','allow-scripts allow-same-origin');
 await expect(iframe).toHaveAttribute('referrerpolicy','no-referrer');
 await expect(iframe).toHaveAttribute('allow',/camera 'none'/);
 // Same origin but different browsing context; different origin; wrong protocol version.
 await page.frameLocator('#sibling').locator('#ready').click();
 await page.frameLocator('#foreign').locator('#ready').click();
 await frame.locator('#wrong-version').click();
 await expect(page.locator('#received-count')).toHaveText('3');
 await expect(status).toHaveText('Frame loaded · awaiting bridge');
 await expect(frame.locator('#theme')).toHaveText('none');
 await frame.locator('#unknown').click();
 await frame.locator('#ready').click();
 await expect(status).toHaveText('Bridge connected');
 await expect(frame.locator('#theme')).toHaveText('light');
 await expect(frame.locator('#visibility')).toHaveText('{"visible":true,"focused":true}');
 await page.getByRole('button',{name:'Toggle theme'}).click();await expect(frame.locator('#theme')).toHaveText('dark');
 await page.getByRole('button',{name:'Toggle focus'}).click();await expect(frame.locator('#visibility')).toHaveText('{"visible":true,"focused":false}');
 await page.getByRole('button',{name:'Toggle focus'}).click();
 await page.getByRole('button',{name:'Toggle visibility'}).click();await expect(frame.locator('#visibility')).toHaveText('{"visible":false,"focused":false}');
 await page.getByRole('button',{name:'Toggle visibility'}).click();await expect(frame.locator('#visibility')).toHaveText('{"visible":true,"focused":true}');
 // A new document at an untrusted origin must not inherit ready state.
 await iframe.evaluate((el:HTMLIFrameElement,url)=>{el.src=url},foreign+'/experiment?embed=os');
 await expect(status).toHaveText('Frame loaded · awaiting bridge');
 await frame.locator('#ready').click();await expect(page.locator('#received-count')).toHaveText('5');
 await expect(status).toHaveText('Frame loaded · awaiting bridge');await expect(frame.locator('#theme')).toHaveText('none');
 await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(iframe).toHaveAttribute('src',app+'/experiment?embed=os');await expect(status).toHaveText('Frame loaded · awaiting bridge');
 await frame.locator('#ready').click();await expect(status).toHaveText('Bridge connected');await expect(frame.locator('#theme')).toHaveText('dark');
 await page.getByRole('button',{name:'Close window'}).click();await expect(iframe).toHaveCount(0);
 await page.getByRole('button',{name:'Launch window'}).click();await expect(status).toHaveText('Frame loaded · awaiting bridge');
 await expect(frame.locator('#theme')).toHaveText('none');
 await page.getByRole('button',{name:'Return to preview'}).click();await expect(iframe).toHaveCount(0);
});
test('real browser timeout removes frame and retries with fresh handshake',async({page})=>{
 await fixture(page);
 await expect(page.locator('#fallback')).toBeVisible({timeout:12000});
 await expect(page.locator('.embed-body iframe')).toHaveCount(0);
 await expect(page.locator('#fallback a')).toHaveAttribute('href',app+'/');
 await page.getByRole('button',{name:'Retry fixture'}).click();
 await expect(page.locator('.embed-bar [role="status"]')).toHaveText('Frame loaded · awaiting bridge');
 await page.frameLocator('.embed-body iframe').locator('#ready').click();
 await expect(page.locator('.embed-bar [role="status"]')).toHaveText('Bridge connected');
});
test('production build stays link-first and CSP denies all frames even with query flags',async({page})=>{
 await page.goto('/?open=physvis&embed=os&url=https%3A%2F%2Fapp.lab-os.test');
 const win=page.locator('#window-physvis');
 await expect(win.getByRole('link',{name:'Open online demo'})).toHaveAttribute('href','https://zhangjszs.github.io/physical-modelvis/');
 await expect(page.locator('iframe')).toHaveCount(0);
 await expect(win.getByRole('button',{name:'Open inline'})).toHaveCount(0);
 await win.getByText('Technical details',{exact:true}).click();
 await expect(win.locator('[data-embed-policy]')).toHaveText('Standalone only: shared origin is not eligible for embedding.');
 await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content',/frame-src 'none'/);
});

test('direct same-origin EmbeddedFrame invocation fails closed before creating an iframe or request',async({page})=>{
 const requests:string[]=[];
 page.on('request',request=>{if(request.url()===host+'/same-origin-target')requests.push(request.url())});
 await fixture(page,true);
 await expect(page.getByText('Inline viewing is not approved.')).toBeVisible();
 await expect(page.locator('.embed-body iframe')).toHaveCount(0);
 await expect(page.locator('iframe[src="'+host+'/same-origin-target"]')).toHaveCount(0);
 assertNoRequests(requests);
 await page.getByRole('button',{name:'Return to preview'}).click();
 await expect(page.getByText('Inline viewing is not approved.')).toHaveCount(0);
});
function assertNoRequests(requests:string[]){expect(requests).toEqual([])}

test('failed iframe response times out to the standalone link, with no residual iframe',async({page})=>{
 await fixture(page,false,true);
 await expect(page.locator('#fallback')).toBeVisible({timeout:12000});
 await expect(page.locator('.embed-body iframe')).toHaveCount(0);
 const link=page.locator('#fallback a');
 await expect(link).toHaveAttribute('href',app+'/');
 await expect(link).toHaveAttribute('target','_blank');
 await expect(link).toHaveAttribute('rel','noopener noreferrer');
});

for(const width of [1440,390])test('PhysVis desktop and deep-link preview lifecycle at '+width,async({page,context})=>{
 await page.setViewportSize({width,height:width===390?844:900});
 const demo='https://zhangjszs.github.io/physical-modelvis/';
 let requests=0;
 // A real popup navigation with a controlled offline response; never contact the demo.
 await context.route(demo+'**',route=>{requests++;return route.fulfill({status:503,contentType:'text/html',body:'Fixture: service unavailable'})});
 await page.goto('/');
 await expect(page.locator('#window-workbench')).toBeVisible();
 await page.getByRole('button',{name:'Launch PhysVis',exact:true}).click();
 const win=page.locator('#window-physvis');
 const link=win.getByRole('link',{name:'Open online demo'});
 await expect(win).toBeVisible();
 await expect(link).toHaveAttribute('href',demo);
 await expect(link).toHaveAttribute('target','_blank');
 await expect(link).toHaveAttribute('rel','noopener noreferrer');
 if(width===390)await expect(page.locator('#window-workbench')).toBeHidden();
 await expect(page.locator('iframe')).toHaveCount(0);
 expect(requests).toBe(0);
 for(const theme of ['Light','Dark']){
  await page.getByRole('button',{name:'Quick settings',exact:true}).click();
  await page.getByRole('button',{name:'Yaru '+theme,exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.os')).toHaveClass(new RegExp('theme-'+theme.toLowerCase()));
  await expect(win).toBeVisible();
  await expect(link).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
 }
 await page.getByRole('button',{name:'Close PhysVis'}).click();
 await expect(win).toHaveCount(0);
 await page.getByRole('button',{name:'Launch PhysVis',exact:true}).click();
 await expect(link).toBeVisible();
 await page.goto('/?open=physvis');
 await expect(link).toBeVisible();
 expect(requests).toBe(0);
 const popupPromise=context.waitForEvent('page');
 await link.click();
 const popup=await popupPromise;
 await popup.waitForLoadState('domcontentloaded');
 await expect(popup).toHaveURL(demo);
 await expect(popup.locator('body')).toContainText('Fixture: service unavailable');
 await popup.close();
 expect(requests).toBeGreaterThan(0);
 await expect(win).toBeVisible();
 await expect(link).toBeVisible();
 await expect(page.locator('iframe')).toHaveCount(0);
 await expect(win.getByRole('button',{name:'Open inline'})).toHaveCount(0);
 await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content',/frame-src 'none'/);
});
