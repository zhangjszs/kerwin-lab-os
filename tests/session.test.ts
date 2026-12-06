import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeLayout,decodeSession,encodeLayout} from '../src/core/layout';
import {initialDesktop,openWindow} from '../src/core/windows';
import {appById} from '../src/registry/apps';

const viewport={width:1300,height:830},allowed=new Set(['notebook','explorer','files']);
const desktop=openWindow(openWindow(initialDesktop,appById('explorer')!,viewport),appById('notebook')!,viewport);

test('session round trip keeps only public ID references for open windows, without UI request counters',()=>{
 const raw=encodeLayout(desktop,{explorer:{id:'physvis',request:17},notebook:{id:'physics',request:22},files:{id:'/notes/physics.mdx',request:30}});
 assert.deepEqual(JSON.parse(raw).content,{explorer:'physvis',notebook:'physics'});
 const decoded=decodeSession(raw,allowed,viewport)!;
 assert.equal(decoded.desktop.active,'notebook');
 assert.deepEqual({...decoded.content},{explorer:'physvis',notebook:'physics'});
 assert.deepEqual(decodeLayout(raw,allowed,viewport),decoded.desktop);
});

test('legacy layout and invalid optional selections leave valid windows intact',()=>{
 const legacy=encodeLayout(desktop),decoded=decodeSession(legacy,allowed,viewport)!;
 assert.deepEqual({...decoded.content},{});
 for(const content of [null,[],{notebook:1,explorer:'x'.repeat(513),files:'/notes'}]){
  const parsed=decodeSession(JSON.stringify({...JSON.parse(legacy),content}),allowed,viewport)!;
  assert.deepEqual(parsed.desktop,decoded.desktop);
  assert.deepEqual({...parsed.content},{});
 }
});
