import {test} from 'node:test';
import assert from 'node:assert/strict';
import {labRegistry,labById} from '../src/registry/lab';
import {validateLabRegistry,filterLabNodes,labNeighbors,labTitle} from '../src/core/lab';
test('Lab registry aggregates existing public evidence and validates references',()=>{
 validateLabRegistry(labRegistry);
 assert.equal(labRegistry.nodes.filter(n=>n.kind==='project').length,5);
 assert.equal(labRegistry.nodes.filter(n=>n.kind==='note').length,3);
 assert.equal(labRegistry.nodes.filter(n=>n.kind==='research').length,3);
 assert.ok(labNeighbors(labRegistry,'note:robotics').some(n=>n.id==='project:ros2'));
 assert.ok(labById('skill:ros%202'));
 assert.equal(filterLabNodes(labRegistry,'LiDAR','skill').length,1);
 assert.equal(filterLabNodes(labRegistry,'PhysVis','project').length,1);
 const source=labRegistry.nodes.find(n=>n.kind==='resource')!;
 assert.equal(labTitle(source,s=>'translated '+s).includes('translated '),true);
});
test('Lab registry fails closed for missing references, duplicate IDs and unsafe sources',()=>{
 assert.throws(()=>validateLabRegistry({...labRegistry,edges:[...labRegistry.edges,{from:'project:physvis',to:'missing',relation:'evidence'}]}));
 assert.throws(()=>validateLabRegistry({...labRegistry,nodes:[...labRegistry.nodes,labRegistry.nodes[0]]}));
 assert.throws(()=>validateLabRegistry({...labRegistry,nodes:[...labRegistry.nodes,{id:'resource:invalid',kind:'resource',title:'x',sources:['javascript:alert(1)']}]}));
 assert.throws(()=>validateLabRegistry({...labRegistry,nodes:[...labRegistry.nodes,{id:'project:invalid',kind:'project',title:'x',sources:['https://example.com'],target:{app:'notebook',id:'invalid'}}]}));
});
