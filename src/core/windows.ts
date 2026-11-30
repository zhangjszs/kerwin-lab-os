import type { AppDefinition, Bounds, DesktopState, Viewport, WindowRecord } from './contracts';
export const initialDesktop:DesktopState={windows:[],active:null,nextZ:1};
export function fitBounds(b:Bounds,v:Viewport):Bounds{
  const width=Math.min(Math.max(Math.min(340,v.width),b.width),v.width),height=Math.min(Math.max(Math.min(240,v.height),b.height),v.height);
  return {x:Math.max(0,Math.min(b.x,v.width-width)),y:Math.max(0,Math.min(b.y,v.height-height)),width,height};
}
function top(w:WindowRecord[]):string|null {return w.filter(x=>!x.minimized).sort((a,b)=>b.z-a.z)[0]?.appId??null;}
export function focusWindow(s:DesktopState,id:string):DesktopState{
  if(!s.windows.some(w=>w.appId===id))return s;
  if(s.active===id&&!s.windows.find(w=>w.appId===id)?.minimized)return s;
  return {...s,active:id,nextZ:s.nextZ+1,windows:s.windows.map(w=>w.appId===id?{...w,minimized:false,z:s.nextZ}:w)};
}
export function openWindow(s:DesktopState,app:AppDefinition,v:Viewport):DesktopState{
  if(s.windows.some(w=>w.appId===app.id))return focusWindow(s,app.id);
  const n=s.windows.length%5;
  const b=fitBounds({x:Math.round((v.width-app.width)/2)+n*22,y:Math.max(16,Math.round((v.height-app.height)/2))+n*18,width:app.width,height:app.height},v);
  return {...s,active:app.id,nextZ:s.nextZ+1,windows:[...s.windows,{...b,appId:app.id,z:s.nextZ,minimized:false,maximized:false}]};
}
export function minimizeWindow(s:DesktopState,id:string):DesktopState{
  const windows=s.windows.map(w=>w.appId===id?{...w,minimized:true}:w);
  return {...s,windows,active:s.active===id?top(windows):s.active};
}
export function closeWindow(s:DesktopState,id:string):DesktopState{
  const windows=s.windows.filter(w=>w.appId!==id);return {...s,windows,active:s.active===id?top(windows):s.active};
}
export function toggleMaximize(s:DesktopState,id:string):DesktopState{
  const f=focusWindow(s,id);return {...f,windows:f.windows.map(w=>w.appId===id?{...w,maximized:!w.maximized}:w)};
}
export function updateBounds(s:DesktopState,id:string,b:Bounds,v:Viewport):DesktopState{
  return {...s,windows:s.windows.map(w=>w.appId===id&&!w.maximized?{...w,...fitBounds(b,v)}:w)};
}
export function fitDesktop(s:DesktopState,v:Viewport):DesktopState{return {...s,windows:s.windows.map(w=>({...w,...fitBounds(w,v)}))};}
