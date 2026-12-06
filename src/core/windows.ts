import type { AppDefinition, Bounds, DesktopState, Viewport, WindowRecord, WorkspaceId, SnapSide } from './contracts';
export const WORKSPACES=[0,1,2] as const;
export const initialDesktop:DesktopState={windows:[],active:null,nextZ:1};
export const workspaceOf=(w:WindowRecord):WorkspaceId=>w.workspace??0;
export const currentWorkspace=(s:DesktopState):WorkspaceId=>s.workspace??0;
export function fitBounds(b:Bounds,v:Viewport):Bounds{
 const width=Math.min(Math.max(Math.min(340,v.width),b.width),v.width),height=Math.min(Math.max(Math.min(240,v.height),b.height),v.height);
 return {x:Math.max(0,Math.min(b.x,v.width-width)),y:Math.max(0,Math.min(b.y,v.height-height)),width,height};
}
export function effectiveBounds(w:WindowRecord,v:Viewport):Bounds{
 if(w.maximized)return {x:0,y:0,width:v.width,height:v.height};
 if(w.snap&&v.width>=680){const half=Math.floor(v.width/2);return {x:w.snap==='left'?0:half,y:0,width:w.snap==='left'?half:v.width-half,height:v.height}}
 return fitBounds(w,v);
}
function top(w:WindowRecord[],workspace:WorkspaceId):string|null{return w.filter(x=>!x.minimized&&workspaceOf(x)===workspace).sort((a,b)=>b.z-a.z)[0]?.appId??null;}
export function switchWorkspace(s:DesktopState,workspace:WorkspaceId):DesktopState{
 if(!WORKSPACES.includes(workspace)||currentWorkspace(s)===workspace)return s;
 return {...s,workspace,active:top(s.windows,workspace)};
}
export function focusWindow(s:DesktopState,id:string):DesktopState{
 const target=s.windows.find(w=>w.appId===id);if(!target)return s;
 const workspace=workspaceOf(target);
 if(s.active===id&&!target.minimized&&currentWorkspace(s)===workspace)return s;
 return {...s,workspace,active:id,nextZ:s.nextZ+1,windows:s.windows.map(w=>w.appId===id?{...w,minimized:false,z:s.nextZ}:w)};
}
export function openWindow(s:DesktopState,app:AppDefinition,v:Viewport):DesktopState{
 if(s.windows.some(w=>w.appId===app.id))return focusWindow(s,app.id);
 const workspace=currentWorkspace(s),n=s.windows.filter(w=>workspaceOf(w)===workspace).length%5;
 const b=fitBounds({x:Math.round((v.width-app.width)/2)+n*22,y:Math.max(16,Math.round((v.height-app.height)/2))+n*18,width:app.width,height:app.height},v);
 return {...s,active:app.id,nextZ:s.nextZ+1,windows:[...s.windows,{...b,appId:app.id,z:s.nextZ,minimized:false,maximized:false,workspace}]};
}
export function minimizeWindow(s:DesktopState,id:string):DesktopState{
 const windows=s.windows.map(w=>w.appId===id?{...w,minimized:true}:w);
 return {...s,windows,active:s.active===id?top(windows,currentWorkspace(s)):s.active};
}
export function closeWindow(s:DesktopState,id:string):DesktopState{
 const windows=s.windows.filter(w=>w.appId!==id);return {...s,windows,active:s.active===id?top(windows,currentWorkspace(s)):s.active};
}
export function moveWindow(s:DesktopState,id:string,workspace:WorkspaceId):DesktopState{
 if(!WORKSPACES.includes(workspace)||!s.windows.some(w=>w.appId===id))return s;
 return focusWindow({...s,windows:s.windows.map(w=>w.appId===id?{...w,workspace}:w)},id);
}
// Organize an open window without changing the viewed workspace or raising it.
export function relocateWindow(s:DesktopState,id:string,workspace:WorkspaceId):DesktopState{
 const target=s.windows.find(w=>w.appId===id);
 if(!target||!WORKSPACES.includes(workspace)||workspaceOf(target)===workspace)return s;
 const windows=s.windows.map(w=>w===target?{...w,workspace}:w);
 return {...s,windows,active:s.active===id?top(windows,currentWorkspace(s)):s.active};
}
export function toggleMaximize(s:DesktopState,id:string):DesktopState{
 const f=focusWindow(s,id);return {...f,windows:f.windows.map(w=>w.appId===id?{...w,maximized:!w.maximized}:w)};
}
export function snapWindow(s:DesktopState,id:string,snap:SnapSide|undefined,v:Viewport):DesktopState{
 if(snap&&v.width<680)return s;
 const f=focusWindow(s,id);return {...f,windows:f.windows.map(w=>w.appId===id?{...w,snap,maximized:false}:w)};
}
export function updateBounds(s:DesktopState,id:string,b:Bounds,v:Viewport):DesktopState{
 const target=s.windows.find(w=>w.appId===id);
 if(!target||target.maximized||target.snap)return s;
 const next=fitBounds(b,v);
 if(next.x===target.x&&next.y===target.y&&next.width===target.width&&next.height===target.height)return s;
 return {...s,windows:s.windows.map(w=>w===target?{...w,...next}:w)};
}
export type ResizeEdge='n'|'s'|'e'|'w'|'ne'|'nw'|'se'|'sw';
export function resizeBounds(b:Bounds,edge:ResizeEdge,dx:number,dy:number,v:Viewport):Bounds{
 const minW=Math.min(340,v.width),minH=Math.min(240,v.height);
 let l=b.x,r=b.x+b.width,t=b.y,bot=b.y+b.height;
 if(edge.includes('w'))l=Math.max(0,Math.min(r-minW,l+dx));
 if(edge.includes('e'))r=Math.min(v.width,Math.max(l+minW,r+dx));
 if(edge.includes('n'))t=Math.max(0,Math.min(bot-minH,t+dy));
 if(edge.includes('s'))bot=Math.min(v.height,Math.max(t+minH,bot+dy));
 return fitBounds({x:l,y:t,width:r-l,height:bot-t},v);
}
export function fitDesktop(s:DesktopState,v:Viewport):DesktopState{
 let changed=false;
 const windows=s.windows.map(w=>{
  const b=fitBounds(w,v);
  if(b.x===w.x&&b.y===w.y&&b.width===w.width&&b.height===w.height)return w;
  changed=true;return {...w,...b};
 });
 return changed?{...s,windows}:s;
}
export function cycleWindow(s:DesktopState,reverse=false):DesktopState{
 const list=s.windows.filter(w=>workspaceOf(w)===currentWorkspace(s)).map(w=>w.appId);
 if(!list.length)return s;const at=list.indexOf(s.active??'');
 return focusWindow(s,list[at<0?(reverse?list.length-1:0):(at+(reverse?-1:1)+list.length)%list.length]);
}
