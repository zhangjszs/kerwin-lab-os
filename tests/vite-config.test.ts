import assert from 'node:assert/strict';
import {test} from 'node:test';
import config from '../vite.config';
import type {Plugin,UserConfig} from 'vite';
test('development CSP removal supports both HTML5 and self-closing tags without affecting build policy',()=>{
 const plugin=(config as UserConfig).plugins?.find(item=>!!item&&typeof item==='object'&&'name' in item&&item.name==='development-csp') as Plugin|undefined;
 assert.ok(plugin);
 assert.equal(plugin.apply,'serve');
 const transform=plugin.transformIndexHtml;
 assert.equal(typeof transform,'function');
 if(typeof transform!=='function')throw Error('Missing development transform');
 for(const tag of ['<meta http-equiv="Content-Security-Policy" content="frame-src \'none\'">','<meta http-equiv="Content-Security-Policy" content="frame-src \'none\'"/>','<META HTTP-EQUIV="CONTENT-SECURITY-POLICY" content="frame-src \'none\'">']){
  const preserved='<meta name="description" content="workspace">';
  assert.equal(transform(tag+preserved,{} as never),preserved);
 }
});
