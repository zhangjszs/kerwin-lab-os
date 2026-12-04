// Exercise the exact release and browser probes against the captured build, without deployment.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {candidateRoot} from './verification-target.mjs';

assert.equal(process.argv.length,2,'Candidate verification accepts no arguments');
assert.match(process.env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
const root=new URL(candidateRoot);
const manifest=new URL('release.json',root);
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host',root.hostname,'--port',root.port,'--strictPort','--base',root.pathname],{stdio:'inherit'});
let startError;
server.once('error',error=>{startError=error});
function assertRunning(){
 if(startError)throw startError;
 if(server.exitCode!==null||server.signalCode!==null)throw Error('Candidate preview exited');
}
async function verify(script){
 assertRunning();
 await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[script,'--candidate'],{stdio:'inherit'});
  child.once('error',reject);
  child.once('exit',(code,signal)=>code===0?resolve():reject(Error(script+' failed: '+(signal??code))));
 });
 assertRunning();
}
try{
 let listening=false;
 for(let i=0;i<60;i++){
  assertRunning();
  try{const response=await fetch(manifest,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(1000)});if(response.ok){listening=true;break}}catch{}
  await pause(250);
 }
 assert.ok(listening,'Candidate preview did not serve release.json');
 await verify('scripts/verify-release.mjs');
 await verify('scripts/verify-production-browser.mjs');
 console.log('Candidate release and browser probes passed; no production deployment verified.');
}finally{
 if(server.exitCode===null&&server.signalCode===null)server.kill();
}
