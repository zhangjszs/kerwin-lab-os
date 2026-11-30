import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveLanguage,translate,languages} from '../src/core/i18n';
test('locale preference and system fallback are deterministic',()=>{
 assert.equal(languages.length,9);
 assert.equal(resolveLanguage('system',['zh-Hant-HK']),'zh-TW');
 assert.equal(resolveLanguage('system',['zh-SG']),'zh-CN');
 assert.equal(resolveLanguage('system',['ja-JP']),'ja');
 assert.equal(resolveLanguage('system',['it-IT','fr-FR']),'fr');
 assert.equal(resolveLanguage('system',['ar-SA']),'en');
 assert.equal(resolveLanguage('de',['ja-JP']),'de');
 assert.equal(translate('en','Launch {name}',{name:'PhysVis'}),'Launch PhysVis');
 assert.equal(translate('en','{count} windows',{count:2}),'2 windows');
});
