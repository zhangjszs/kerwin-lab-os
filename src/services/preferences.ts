import type {DesktopState,Viewport,WallpaperChoice} from '../core/contracts';
import {decodeSession,encodeLayout,type ContentSelections} from '../core/layout';
import {workspaceNamesFrom,type WorkspaceNames} from '../core/workspace-names';

export const WALLPAPERS=['resolute','aubergine','dune'] as const;
export function isWallpaper(value:unknown):value is WallpaperChoice{
  return typeof value==='string'&&(WALLPAPERS as readonly string[]).includes(value);
}
const keys={wallpaper:'lab-os-wallpaper',remember:'lab-os-remember-layout',layout:'lab-os-layout-v1'};
function read(key:string):string|null{try{return localStorage.getItem(key)}catch{return null}}
function write(key:string,value:string|null){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{/* Browsing must remain usable without storage. */}}
export function readWallpaper():WallpaperChoice{const value=read(keys.wallpaper);return isWallpaper(value)?value:'resolute'}
export function saveWallpaper(value:WallpaperChoice){write(keys.wallpaper,value)}
export function readRememberLayout(){return read(keys.remember)==='true'}
export function saveRememberLayout(value:boolean){write(keys.remember,value?'true':null);if(!value)write(keys.layout,null)}
export function readSession(allowed:ReadonlySet<string>,viewport:Viewport){return decodeSession(read(keys.layout),allowed,viewport)}
export function saveSession(desktop:DesktopState,selections:ContentSelections){write(keys.layout,encodeLayout(desktop,selections))}

// Dock preferences are independent of opt-in layout memory.
export function readDockPins(defaults:string[],allowed:ReadonlySet<string>):string[]{
 const raw=read('lab-os-dock-pins');if(!raw)return defaults;
 try{const values:unknown=JSON.parse(raw);if(!Array.isArray(values))return defaults;return [...new Set(values.filter((id):id is string=>typeof id==='string'&&allowed.has(id)))];}catch{return defaults}
}
export function saveDockPins(ids:string[]){write('lab-os-dock-pins',JSON.stringify(ids))}


// Labels are a preference, independent of opt-in window geometry.
const namesKey='lab-os-workspace-names-v1';
export function readWorkspaceNames():WorkspaceNames{
 try{return workspaceNamesFrom(JSON.parse(read(namesKey)??'null'))}catch{return {}}
}
export function saveWorkspaceNames(names:WorkspaceNames){
 write(namesKey,Object.keys(names).length?JSON.stringify(names):null);
}
