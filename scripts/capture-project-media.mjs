// Optional build-time capture of explicitly registered public live websites.
// Missing media leaves the project links and operating hint available.
import {readFile,mkdir,access,rename,rm} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const projects=JSON.parse(await readFile(new URL('../src/registry/projects.json',import.meta.url),'utf8'));
const folder=new URL('../src/assets/projects/',import.meta.url);
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const project of projects){
  const media=project.media;
  if(project.showcaseType!=='live-web'||!media?.captureText||media.kind!=='screenshot'||media.source!==project.demoUrl||!/^[a-z0-9-]+\.png$/.test(media.file))continue;
  const file=new URL(media.file,folder),temp=new URL(media.file+'.tmp',folder);
  try{await access(file);continue}catch{}
  const url=new URL(project.demoUrl);
  if(url.protocol!=='https:'||url.username||url.password)continue;
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block',reducedMotion:'reduce'});
  try{
   const page=await context.newPage();
   const response=await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:20000});
   if(!response?.ok()||new URL(page.url()).origin!==url.origin)throw Error('Unconfirmed public response');
   await page.waitForFunction(needle=>document.body.innerText.includes(needle),media.captureText,{timeout:10000});
   if(new URL(page.url()).origin!==url.origin)throw Error('Unexpected redirect');
   await page.screenshot({path:temp.pathname,type:'png',animations:'disabled',timeout:10000});
   await rename(temp,file);
   console.log('Captured public website: '+project.id+' -> '+media.file);
  }catch(error){await rm(temp,{force:true});console.warn('No verified capture for '+project.id+'; continuing with project links: '+error.message)}
  finally{await context.close()}
 }
}catch(error){console.warn('Optional media capture unavailable: '+error.message)}
finally{await browser?.close()}
