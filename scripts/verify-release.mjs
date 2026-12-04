// Verify the exact deployed revision and share assets; no credentials or browser storage.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {verificationTarget} from './verification-target.mjs';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const commit=process.env.GITHUB_SHA;
assert.match(commit??'',/^[a-f0-9]{40}$/);
const {root,label}=verificationTarget(process.argv.slice(2));
async function get(path){
 const u=new URL(path,root);u.searchParams.set('revision',commit);
 const r=await fetch(u,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
 assert.ok(r.ok,u.href+' HTTP '+r.status);return r;
}
let error;
for(let attempt=0;attempt<8;attempt++){
 try{
  const manifest=await (await get('release.json')).json();
  assert.equal(manifest.version,version);assert.equal(manifest.commit,commit);
  for(const [path,w,h] of [['social/yaru-light.png',1440,900],['social/yaru-dark.png',1440,900],['social/og-cover.png',1200,630]]){
   const entry=manifest.files[path];
   assert.equal(entry.width,w);assert.equal(entry.height,h);
   const r=await get(path);assert.match(r.headers.get('content-type')??'',/^image\/png/i);
   const data=Buffer.from(await r.arrayBuffer());assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);
   assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);
  }
  for(const path of ['', '?open=physvis','?open=ros2','?open=guidance','?open=weibo','?open=notebook']){
   const html=await (await get(path)).text();
   assert.match(html,/Kerwin Lab OS — Engineering Workspace/);
   assert.match(html,/property="og:image" content="https:\/\/zhangjszs\.github\.io\/kerwin-lab-os\/social\/og-cover\.png/);
   assert.match(html,/name="twitter:card" content="summary_large_image"/);
   assert.match(html,/rel="canonical" href="https:\/\/zhangjszs\.github\.io\/kerwin-lab-os\/"/);
   assert.ok(html.includes("frame-src 'none'"));
  }
  assert.match(await (await get('favicon.svg')).text(),/<svg\b/);
  console.log('Verified '+label+' version '+version+' / '+commit+', all three PNG hashes and share metadata on direct links.');
  process.exit(0);
 }catch(e){error=e;console.warn('Verification ('+label+') attempt '+(attempt+1)+': '+e.message);if(attempt<7)await new Promise(r=>setTimeout(r,5000))}
}
throw error;
