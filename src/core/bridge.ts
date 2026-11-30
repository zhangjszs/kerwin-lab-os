import type {Theme} from './contracts';
export const BRIDGE_VERSION=1;
export function embedURL(url:string):URL {const u=new URL(url);if(u.protocol!=='https:')throw new Error('HTTPS required');u.searchParams.set('embed','os');return u;}
export function isReadyMessage(event:Pick<MessageEvent,'origin'|'source'|'data'>,origin:string,source:Window|null):boolean {
  return !!source&&event.source===source&&event.origin===origin&&typeof event.data==='object'&&event.data!==null&&event.data.version===BRIDGE_VERSION&&event.data.type==='APP_READY';
}
export function sendTheme(target:Window|null,origin:string,theme:Theme){target?.postMessage({version:BRIDGE_VERSION,type:'OS_THEME_SYNC',theme},origin);}
export function sendVisibility(target:Window|null,origin:string,visible:boolean,focused:boolean){target?.postMessage({version:BRIDGE_VERSION,type:'OS_WINDOW_VISIBILITY',visible,focused},origin);}
