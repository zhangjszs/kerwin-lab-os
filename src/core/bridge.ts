import type {Theme} from './contracts';
export const BRIDGE_VERSION=1;
export const BRIDGE_TIMEOUT_MS=8000;
export function isBridgeOrigin(origin:string):boolean{
 try{const url=new URL(origin);return url.protocol==='https:'&&url.origin===origin&&!url.username&&!url.password}catch{return false}
}
export function embedURL(url:string):URL {
 const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)throw new Error('Public HTTPS required');
 u.searchParams.set('embed','os');return u;
}
export function isReadyMessage(event:Pick<MessageEvent,'origin'|'source'|'data'>,origin:string,source:Window|null):boolean {
 return isBridgeOrigin(origin)&&!!source&&event.source===source&&event.origin===origin&&typeof event.data==='object'&&event.data!==null&&!Array.isArray(event.data)&&event.data.version===BRIDGE_VERSION&&event.data.type==='APP_READY';
}
export function sendTheme(target:Window|null,origin:string,theme:Theme){
 if(isBridgeOrigin(origin)&&(theme==='light'||theme==='dark'))target?.postMessage({version:BRIDGE_VERSION,type:'OS_THEME_SYNC',theme},origin);
}
export function sendVisibility(target:Window|null,origin:string,visible:boolean,focused:boolean){
 if(isBridgeOrigin(origin))target?.postMessage({version:BRIDGE_VERSION,type:'OS_WINDOW_VISIBILITY',visible,focused:visible&&focused},origin);
}
export type BridgeView={theme:Theme;visible:boolean;focused:boolean};
// An instance belongs to one iframe attempt. Never trust a message from another WindowProxy.
export function createBridgeSession(origin:string,target:()=>Window|null,view:()=>BridgeView){
 if(!isBridgeOrigin(origin))throw Error('Explicit HTTPS origin required');
 let readySource:Window|null=null,disposed=false;
 function sync(){
  const current=target();
  if(disposed||!current||current!==readySource)return false;
  const state=view();
  sendTheme(current,origin,state.theme);sendVisibility(current,origin,state.visible,state.focused);return true;
 }
 return {
  get ready(){return !disposed&&!!readySource&&target()===readySource},
  receive(event:Pick<MessageEvent,'origin'|'source'|'data'>){
   const current=target();
   if(disposed||!isReadyMessage(event,origin,current))return false;
   readySource=current;return sync();
  },
  sync,
  dispose(){disposed=true;readySource=null}
 };
}
