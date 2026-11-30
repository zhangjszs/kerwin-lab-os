// Generate real browser screenshots from the built application, never from mock artwork.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {chromium} from '@playwright/test';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const commit=process.env.GITHUB_SHA??null;
if(commit!==null&&!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid build commit');
const base='http://127.0.0.1:4174/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:'inherit'});
let browser;
const files={};
try{
 let listening=false;
 for(let i=0;i<60;i++){
  if(server.exitCode!==null)throw Error('Preview exited');
  try{if((await fetch(base,{signal:AbortSignal.timeout(1000)})).ok){listening=true;break}}catch{}
  await new Promise(r=>setTimeout(r,250));
 }
 if(!listening)throw Error('Preview did not start');
 await mkdir('dist/social',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const [name,theme,width,height] of [['yaru-light','light',1440,900],['yaru-dark','dark',1440,900],['og-cover','light',1200,630]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await context.addInitScript(t=>localStorage.setItem('lab-os-theme',t),theme);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'load'});
   await page.getByRole('heading',{name:"Hi, I'm Kerwin."}).waitFor({timeout:15000});
   await page.waitForFunction(v=>document.querySelector('#window-workbench .app-footer')?.textContent?.includes(v),version);
   await page.waitForFunction(t=>document.querySelector('.os')?.classList.contains('theme-'+t),theme);
   await page.waitForFunction(()=>!document.body.innerText.includes('Loading public repository data…'));
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
   if(errors.length)throw Error(errors.join('; '));
   const path='social/'+name+'.png';
   const png=await page.screenshot({path:'dist/'+path,type:'png',animations:'disabled'});
   files[path]={sha256:createHash('sha256').update(png).digest('hex'),width,height};
   console.log('Captured actual desktop: '+path+' ('+width+'x'+height+')');
  }finally{await context.close()}
 }
 await writeFile('dist/release.json',JSON.stringify({version,commit,files},null,2)+'\n');
}finally{await browser?.close();server.kill()}
