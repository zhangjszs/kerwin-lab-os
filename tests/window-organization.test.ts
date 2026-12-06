import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialDesktop,openWindow,relocateWindow,minimizeWindow,currentWorkspace,workspaceOf} from '../src/core/windows';
import {appById} from '../src/registry/apps';
import type {WorkspaceId} from '../src/core/contracts';

const viewport={width:1280,height:820};
const build=()=>openWindow(openWindow(initialDesktop,appById('explorer')!,viewport),appById('terminal')!,viewport);

test('moving the active window leaves the viewed workspace and gives focus to its next live window',()=>{
 const state=build(),original=state.windows[1],moved=relocateWindow(state,'terminal',2);
 assert.equal(currentWorkspace(moved),0);
 assert.equal(moved.active,'explorer');
 assert.equal(moved.nextZ,state.nextZ);
 assert.deepEqual(moved.windows[1],{...original,workspace:2});
 assert.equal(moved.windows[0],state.windows[0]);
 assert.equal(currentWorkspace(relocateWindow(moved,'explorer',1)),0);
 assert.equal(relocateWindow(moved,'explorer',1).active,null);
});

test('organizing a minimized window preserves minimized state and ignores invalid or unchanged moves',()=>{
 const state=minimizeWindow(build(),'terminal'),moved=relocateWindow(state,'terminal',2);
 assert.equal(moved.active,'explorer');
 assert.equal(moved.windows[1].minimized,true);
 assert.equal(workspaceOf(moved.windows[1]),2);
 assert.equal(relocateWindow(moved,'terminal',2),moved);
 assert.equal(relocateWindow(moved,'unknown',1),moved);
 assert.equal(relocateWindow(moved,'terminal',5 as WorkspaceId),moved);
});
