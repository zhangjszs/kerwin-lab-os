import assert from 'node:assert/strict';
import {test} from 'node:test';
import {virtualFiles,labRegistry} from '../src/registry/lab';
import {projects} from '../src/registry/apps';
import {buildVirtualFiles,resolveVirtualPath,virtualChildren,virtualText} from '../src/core/virtual-files';
import {executeCommand} from '../src/core/commands';
test('virtual tree is derived from registered evidence and supports safe navigation',()=>{
 assert.ok(virtualChildren(virtualFiles,'/').some(e=>e.path==='/notes'));
 assert.equal(resolveVirtualPath(virtualFiles,'/projects/physvis','../../notes/physics.mdx')?.noteId,'physics');
 assert.match(virtualText(virtualFiles.get('/projects/physvis/overview.md')!)??'',/PhysVis/);
 for(const input of ['/etc/passwd','../../etc/passwd','/notes/%2e%2e','/notes/physics.mdx/../architecture.mdx','https://example.com','/notes\\physics.mdx','/notes/physics.mdx/'])assert.equal(resolveVirtualPath(virtualFiles,'/',input),undefined,input);
});
test('terminal commands resolve only virtual paths, never real files or arbitrary execution',()=>{
 assert.equal(executeCommand('pwd','/notes').text,'/notes');
 assert.equal(executeCommand('cd /notes').cwd,'/notes');
 assert.match(executeCommand('ls','/notes').text,/physics.mdx/);
 assert.equal(executeCommand('cat physics.mdx','/notes').readNote,'physics');
 assert.deepEqual(executeCommand('open /notes/physics.mdx').content,{app:'files',id:'/notes/physics.mdx'});
 assert.equal(executeCommand('cat /etc/passwd').readNote,undefined);
 assert.equal(executeCommand('rm /notes/physics.mdx').content,undefined);
 assert.equal(executeCommand('cd /notes/physics.mdx').cwd,undefined);
});

test('ls always resolves paths relative to cwd; app listing is a separate command',()=>{
 const listing=executeCommand('ls /projects').text;
 assert.match(listing,/physvis\//);
 assert.equal(executeCommand('ls projects','/').text,listing);
 assert.equal(executeCommand('ls projects','/media').text,'Virtual path not found.');
 assert.equal(executeCommand('ls ../projects','/media').text,listing);
 assert.equal(executeCommand('ls /projects','/media').text,listing);
 assert.equal(executeCommand('ls','/projects').text,listing);
 assert.equal(executeCommand('ls apps','/media').text,'Virtual path not found.');
 assert.equal(executeCommand('ls apps','/').text,'Virtual path not found.');
 assert.match(executeCommand('apps','/media').text,/terminal/);
});
test('media filenames are encoded as opaque virtual segments without weakening registry validation',()=>{
 const project=projects.find(p=>p.id==='physvis')!;
 const tree=buildVirtualFiles(labRegistry,projects.map(p=>p.id===project.id?{...p,media:{...p.media!,file:'overview image.png'}}:p));
 const path='/media/physvis/overview%20image.png';
 assert.equal(tree.get(path)?.mediaProjectId,'physvis');
 assert.equal(resolveVirtualPath(tree,'/media/physvis','overview%20image.png')?.path,path);
 assert.equal(resolveVirtualPath(tree,'/media/physvis','overview image.png'),undefined);
});
