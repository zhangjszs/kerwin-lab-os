import assert from 'node:assert/strict';
import {test} from 'node:test';
import {calculate,formatCalculatorResult} from '../src/core/calculator.ts';
test('arithmetic precedence and grouping',()=>{
 assert.equal(calculate('2+3*4'),14);assert.equal(calculate('(2+3)*4'),20);assert.equal(calculate('8/2/2'),2);
});
test('signed, decimal and scientific values',()=>{
 assert.equal(calculate(' -2 * (-3+.5) '),5);assert.equal(calculate('1e3+2.5e-1'),1000.25);
});
test('invalid expressions and non-finite results fail closed',()=>{
 for(const input of ['','2(3)','1/0','0/0','1e999','2+','(2','2 3','2 3x','1 e3','Math.PI','alert(1)','2**3','1'.repeat(257)])assert.throws(()=>calculate(input));
});

test('presentation hides floating point tails and negative zero without changing arithmetic',()=>{
 assert.equal(calculate('0.1+0.2'),0.30000000000000004);
 assert.equal(formatCalculatorResult(calculate('0.1+0.2')),'0.3');
 assert.equal(formatCalculatorResult(calculate('-0')),'0');
 assert.equal(formatCalculatorResult(calculate('1/3')),'0.333333333333');
 assert.equal(formatCalculatorResult(Number.MAX_VALUE),'1.79769313486e+308');
});

test('exact integer results retain every digit, including the safe limits',()=>{
 for(const value of [1000000000001,-123456789012345,Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER]){
  assert.equal(formatCalculatorResult(value),String(value));
 }
 assert.equal(formatCalculatorResult(calculate('1e12+1')),'1000000000001');
});
