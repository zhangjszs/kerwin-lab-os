export type Theme = 'dark' | 'light';
export type WallpaperChoice = 'resolute' | 'aubergine' | 'dune';
export type AppMode = 'native' | 'content' | 'embed' | 'external';
export type IconName = 'grid'|'folder'|'flask'|'note'|'terminal'|'settings'|'external'|'search'|'chevron'|'minus'|'square'|'restore'|'close'|'code'|'layers'|'github'|'sun'|'moon'|'info'|'arrow'|'globe'|'clock'|'check'|'maximize';
export interface AppDefinition { id:string; name:string; subtitle:string; icon:IconName; color:string; mode:AppMode; width:number; height:number; dock?:boolean; url?:string; }
export type ProjectStatus = 'demo' | 'source';
export interface ProjectDefinition { id:string; name:string; subtitle:string; description:string; category:string; tags:string[]; repo?:string; url:string; appId?:string; color:string; status?:ProjectStatus; role?:string; highlights?:string[]; architecture?:{label:string;detail:string}[]; cover?:'physvis-overview'; reference?:string; }
export interface Bounds { x:number;y:number;width:number;height:number; }
export interface WindowRecord extends Bounds { appId:string; z:number; minimized:boolean; maximized:boolean; }
export interface DesktopState { windows:WindowRecord[]; active:string|null; nextZ:number; }
export interface Viewport { width:number;height:number; }
export interface AppContext { openApp:(id:string)=>void; theme:Theme; setTheme:(theme:Theme)=>void; wallpaper:WallpaperChoice; setWallpaper:(wallpaper:WallpaperChoice)=>void; rememberLayout:boolean; setRememberLayout:(remember:boolean)=>void; visible:boolean; active:boolean; }
export interface SnapshotEntry { repo:string; status:'ok'|'stale'|'unavailable'; fetchedAt?:string; stars?:number; release?:string|null; commit?:{sha:string;message:string;date:string;url:string}|null; }
export interface Snapshot { generatedAt:string|null; entries:SnapshotEntry[]; }
