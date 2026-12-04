import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tokenizeCode,type CodeMode} from '../src/core/code-preview';

function tokens(source:string,mode:CodeMode){
 const parsed=tokenizeCode(source,mode);
 for(const {offset,value} of parsed)assert.equal(source.slice(offset,offset+value.length),value);
 return parsed.map(({kind,value})=>[kind,value]);
}

test('JavaScript keeps private fields and colors out of comments',()=>{
 assert.deepEqual(tokens('class C { #x = "#e95420"; #type = 3; } // trailing\n/* multiline\ncomment */','JavaScript / TypeScript'),[
  ['keyword','class'],['string','"#e95420"'],['number','3'],['comment','// trailing'],['comment','/* multiline\ncomment */'],
 ]);
});

test('Python knows # and triple-quoted strings but not C-style comments',()=>{
 assert.deepEqual(tokens('def f(): return 8 // 2 # trailing\ns = """# not a comment\n// also text"""\nconst = None','Python'),[
  ['keyword','def'],['keyword','return'],['number','8'],['number','2'],['comment','# trailing'],
  ['string','"""# not a comment\n// also text"""'],['keyword','None'],
 ]);
});

test('C++ keeps #include out of comments and uses C++ literals and keywords',()=>{
 assert.deepEqual(tokens('#include <vector>\nint x = 2; /* block */ // end\n#e95420 nullptr def','C++'),[
  ['keyword','int'],['number','2'],['comment','/* block */'],['comment','// end'],['keyword','nullptr'],
 ]);
});

test('JSON highlights only valid strings, numbers and literals',()=>{
 assert.deepEqual(tokens('{"url":"https://example.test/#x","n":-2.3e+4, "v":[true,false,null], let def // ignored }','JSON'),[
  ['string','"url"'],['string','"https://example.test/#x"'],['string','"n"'],['number','-2.3e+4'],
  ['string','"v"'],['keyword','true'],['keyword','false'],['keyword','null'],
 ]);
});

test('plain, oversized and token-heavy previews do not create token nodes',()=>{
 assert.deepEqual(tokens('const x = 3; # color','Plain text'),[]);
 assert.deepEqual(tokens('const x = 3;\n'.padEnd(12001,' '),'JavaScript / TypeScript'),[]);
 assert.deepEqual(tokens('0 '.repeat(1501),'JSON'),[]);
});
