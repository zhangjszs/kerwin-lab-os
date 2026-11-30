import assert from 'node:assert/strict';
import {test} from 'node:test';
import {connectLabOS} from '../public/sdk/bridge-v1.mjs';
const origin='https://zhangjszs.github.io';
function fixture(){
 const sent:unknown[][]=[],listeners=new Set<(event: any)=>void>();
 const parent={postMessage:(...args:unknown[])=>sent.push(args)};
 const env={location:{origin:'https://independent.example',search:'?embed=os'},parent,
  addEventListener:(_type:string,fn:(event:any)=>void)=>listeners.add(fn),
  removeEventListener:(_type:string,fn:(event:any)=>void)=>listeners.delete(fn)};
 function emit(data:unknown,eventOrigin=origin,source:unknown=parent){for(const fn of listeners)fn({origin:eventOrigin,source,data})}
 return {env,parent,sent,listeners,emit};
}
test('SDK is inert outside explicit independent embed mode',()=>{
 for(const host of ['*','http://example.com','https://example.com/path','https://independent.example','https://a:b@example.com']){
  const f=fixture();const c=connectLabOS({hostOrigin:host},f.env as unknown as Window);assert.equal(c.connected,false);assert.equal(c.ready(),false);assert.equal(f.listeners.size,0);
 }
 const f=fixture();f.env.location.search='';assert.equal(connectLabOS({hostOrigin:origin},f.env as unknown as Window).connected,false);
 f.env.location.search='?embed=os';f.env.parent=f.env as any;assert.equal(connectLabOS({hostOrigin:origin},f.env as unknown as Window).connected,false);
});
test('SDK validates origin, source, version, payload and disposal',()=>{
 const f=fixture();const themes:string[]=[],states:unknown[]=[];
 const c=connectLabOS({hostOrigin:origin,onTheme:t=>themes.push(t),onVisibility:s=>states.push(s)},f.env as unknown as Window);
 assert.equal(c.connected,true);assert.deepEqual(f.sent,[]);assert.equal(c.ready(),true);
 assert.deepEqual(f.sent,[[{type:'APP_READY',version:1},origin]]);
 const theme={type:'OS_THEME_SYNC',version:1,theme:'dark'};
 f.emit(theme,'https://evil.example');f.emit(theme,origin,{});f.emit({...theme,version:2});f.emit({...theme,theme:'invalid'});f.emit(null);f.emit({type:'EXECUTE',version:1});
 assert.deepEqual(themes,[]);f.emit(theme);assert.deepEqual(themes,['dark']);
 f.emit({type:'OS_WINDOW_VISIBILITY',version:1,visible:false,focused:true});
 f.emit({type:'OS_WINDOW_VISIBILITY',version:1,visible:'yes',focused:false});
 f.emit({type:'OS_WINDOW_VISIBILITY',version:1,visible:false,focused:false});
 assert.deepEqual(states,[{visible:false,focused:false}]);
 c.dispose();c.dispose();f.emit(theme);assert.deepEqual(themes,['dark']);assert.equal(c.ready(),false);assert.equal(f.listeners.size,0);
});
