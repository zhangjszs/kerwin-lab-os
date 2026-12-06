import assert from 'node:assert/strict';
import {test} from 'node:test';
import {workspaceNamesFrom} from '../src/core/workspace-names';

test('workspace names validate only known IDs and ignore invalid entries',()=>{
 for(const value of [null,'bad',42,[],false])assert.deepEqual(workspaceNamesFrom(value),{});
 assert.deepEqual(workspaceNamesFrom({0:' \t考研 408\r ',1:' ',2:3,4:'ignore'}),{0:'考研 408'});
});
test('workspace labels limit code points and discard invisible control overrides',()=>{
 assert.deepEqual(workspaceNamesFrom({0:'\u202eBuild',1:'🚀'.repeat(36),2:'<b>Text</b>'}),{0:'Build',1:'🚀'.repeat(32),2:'<b>Text</b>'});
});
