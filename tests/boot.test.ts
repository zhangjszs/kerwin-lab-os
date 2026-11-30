import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeBootPreferences,shouldShowBoot} from '../src/core/boot';
test('boot preferences default safely and validate stored style',()=>{
 assert.deepEqual(decodeBootPreferences(null),{enabled:true,style:'plymouth'});
 assert.deepEqual(decodeBootPreferences('{broken'),{enabled:true,style:'plymouth'});
 assert.deepEqual(decodeBootPreferences('{"enabled":false,"style":"verbose"}'),{enabled:false,style:'verbose'});
 assert.deepEqual(decodeBootPreferences('{"style":"unknown"}'),{enabled:true,style:'plymouth'});
});
test('first visit only, opt-out and reduced motion',()=>{
 const p=decodeBootPreferences(null);
 assert.equal(shouldShowBoot(p,false,false),true);
 assert.equal(shouldShowBoot(p,true,false),false);
 assert.equal(shouldShowBoot(p,false,true),false);
 assert.equal(shouldShowBoot({...p,enabled:false},false,false),false);
});
