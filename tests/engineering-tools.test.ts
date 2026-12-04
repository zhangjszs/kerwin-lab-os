import assert from 'node:assert/strict';
import {test} from 'node:test';
import {engineering,elapsedMs,countdownMs,clockText,timerDuration,numbers} from '../src/core/engineering-tools.ts';
const solve=(op:Parameters<typeof engineering>[0],a:string,b='')=>engineering(op,a,b,'','');
test('matrix determinant, inverse and multiplication',()=>{
 assert.deepEqual(solve('det','1 2 3 4'),[-2]);assert.deepEqual(solve('inverse','1 2 3 4'),[-2,1,1.5,-.5]);assert.deepEqual(solve('multiply','1 2 3 4','5 6 7 8'),[19,22,43,50]);assert.throws(()=>solve('inverse','1 2 2 4'));
});
test('vector dot, cross and magnitude',()=>{
 assert.deepEqual(solve('dot','1 2 3','4 5 6'),[32]);assert.deepEqual(solve('cross','1 0 0','0 1 0'),[0,0,1]);assert.deepEqual(solve('norm','3 4 0'),[5]);
});
test('unit conversion and invalid input',()=>{
 assert.deepEqual(engineering('speed','36','','km/h','m/s'),[10]);assert.deepEqual(engineering('angle','180','','deg','rad'),[Math.PI]);assert.deepEqual(engineering('mass','1000','','g','kg'),[1]);assert.throws(()=>engineering('length','1','','constructor','m'));for(const input of ['1e999','NaN','1x','0x10','1 2'])assert.throws(()=>numbers(input,1));assert.throws(()=>solve('dot','1e308 1 1','1e308 1 1'));
});
test('elapsed and countdown use timestamps rather than tick counts',()=>{
 assert.equal(elapsedMs(6000,1000,2000),7000);assert.equal(elapsedMs(6000,null,2000),2000);assert.equal(countdownMs(9000,6000,999),0);assert.equal(countdownMs(1000,6000,0),5000);assert.equal(clockText(3661000),'01:01:01');assert.equal(timerDuration('60'),60000);for(const n of ['0','-1','1.5','86401','NaN'])assert.throws(()=>timerDuration(n));
});
