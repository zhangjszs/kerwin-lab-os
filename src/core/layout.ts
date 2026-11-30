import type {DesktopState,Viewport,WindowRecord} from './contracts';
import {fitBounds} from './windows';

type SavedLayout={version:1;active:string|null;windows:WindowRecord[]};
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
function finite(value:unknown):value is number{return typeof value==='number'&&Number.isFinite(value);}
export function encodeLayout(desktop:DesktopState):string{
  const saved:SavedLayout={version:1,active:desktop.active,windows:desktop.windows};
  return JSON.stringify(saved);
}
export function decodeLayout(raw:string|null,allowed:ReadonlySet<string>,viewport:Viewport):DesktopState|null{
  if(!raw||raw.length>100000)return null;
  let data:unknown;try{data=JSON.parse(raw)}catch{return null}
  if(!record(data)||data.version!==1||!Array.isArray(data.windows))return null;
  const seen=new Set<string>(),windows:WindowRecord[]=[];
  for(const item of data.windows){
    if(!record(item)||typeof item.appId!=='string'||!allowed.has(item.appId)||seen.has(item.appId)||
       !finite(item.x)||!finite(item.y)||!finite(item.width)||!finite(item.height)||item.width<=0||item.height<=0||
       !finite(item.z)||typeof item.minimized!=='boolean'||typeof item.maximized!=='boolean')continue;
    seen.add(item.appId);
    windows.push({...fitBounds({x:item.x,y:item.y,width:item.width,height:item.height},viewport),appId:item.appId,z:item.z,minimized:item.minimized,maximized:item.maximized});
  }
  if(data.windows.length&&!windows.length)return null;
  const normalized=windows.sort((a,b)=>a.z-b.z).map((w,i)=>({...w,z:i+1}));
  const top=[...normalized].reverse().find(w=>!w.minimized)?.appId??null;
  const active=normalized.some(w=>w.appId===data.active&&!w.minimized)?data.active as string:top;
  return {windows:normalized,active,nextZ:normalized.length+1};
}
