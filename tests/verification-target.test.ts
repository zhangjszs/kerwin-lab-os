import assert from 'node:assert/strict';
import {test} from 'node:test';
import {verificationTarget} from '../scripts/verification-target.mjs';

test('verification defaults to the exact public deployment',()=>{
 assert.deepEqual(verificationTarget([]),{root:'https://zhangjszs.github.io/kerwin-lab-os/',label:'production'});
});
test('candidate verification is explicit and limited to the deployment-shaped loopback path',()=>{
 assert.deepEqual(verificationTarget(['--candidate']),{root:'http://127.0.0.1:4175/kerwin-lab-os/',label:'local candidate preview'});
});
test('unknown switches, arbitrary URLs and mixed modes cannot redirect the verifier',()=>{
 for(const args of [['--production'],['--url','http://example.test/'],['https://example.test/'],['--candidate','https://example.test/'],['--candidate','--candidate']])assert.throws(()=>verificationTarget(args));
});
