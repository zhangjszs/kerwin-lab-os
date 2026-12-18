import type {PerceptionLink,PerceptionSelection} from './perception-link';
export type Theme = 'dark' | 'light';
export type WallpaperChoice = 'resolute' | 'aubergine' | 'dune';
export type AppMode = 'native' | 'content' | 'project' | 'embed' | 'external';
export type IconName = 'grid'|'folder'|'flask'|'note'|'terminal'|'settings'|'external'|'search'|'chevron'|'minus'|'square'|'restore'|'close'|'code'|'layers'|'github'|'sun'|'moon'|'info'|'arrow'|'globe'|'clock'|'check'|'maximize'|'robotics'|'guidance'|'analytics'|'graph'|'mission'|'journey'|'files'|'assistant'|'playground'|'engineeringlab'|'perception'|'contacts'|'huatlab'|'calculator'|'texteditor'|'systemmonitor'|'clocks'|'imageviewer'|'documentviewer'|'softwarecenter'|'notifications'|'engineeringcalc'|'codeeditor';
export interface AppDefinition { id:string; name:string; subtitle:string; icon:IconName; color:string; mode:AppMode; width:number; height:number; dock?:boolean; url?:string; }
export type ShowcaseType = 'live-web' | 'data-report' | 'engineering-case';
export interface ProjectMedia { file:string; kind:'screenshot'|'diagram'; alt:string; source:string; width:number; height:number; captureText?:string; }
export interface ProjectDefinition { id:string; name:string; subtitle:string; description:string; category:string; tags:string[]; repo:string; showcaseType:ShowcaseType; demoUrl?:string; reportUrl?:string; embedUrl?:string; url:string; appId?:string; color:string; role?:string; highlights?:string[]; architecture?:{label:string;detail:string}[]; media?:ProjectMedia; dataDimensions?:string[]; reference?:string; }
export interface ProjectSelection {id:string;request:number;}
export type ContentAppId='explorer'|'notebook'|'graph'|'files'|'playground';
export interface Bounds { x:number;y:number;width:number;height:number; }
export type WorkspaceId = 0|1|2;
export type SnapSide = 'left'|'right';
export interface WindowRecord extends Bounds { workspace?:WorkspaceId; snap?:SnapSide; appId:string; z:number; minimized:boolean; maximized:boolean; }
export interface DesktopState { workspace?:WorkspaceId; windows:WindowRecord[]; active:string|null; nextZ:number; }
export interface Viewport { width:number;height:number; }
export type DesktopEventKind='opened'|'closed'|'minimized'|'restored'|'pinned'|'unpinned'|'timer';
export interface DesktopEvent { id:number; kind:DesktopEventKind; appId:string; time:number; }
export interface DesktopInfo { windows:readonly Pick<WindowRecord,'appId'|'minimized'>[]; active:string|null; pins:readonly string[]; events:readonly DesktopEvent[]; togglePin:(id:string)=>void; clearEvents:()=>void; }
export interface AppContext { perceptionSelection?:PerceptionSelection; perceptionFocusReady?:boolean; openPerceptionLesson?:(link:PerceptionLink)=>void; desktopInfo?:DesktopInfo; notifyTimer?:()=>void; openApp:(id:string)=>void; openContent:(app:ContentAppId,id:string|null)=>void; contentSelection?:ProjectSelection; theme:Theme; setTheme:(theme:Theme)=>void; wallpaper:WallpaperChoice; setWallpaper:(wallpaper:WallpaperChoice)=>void; rememberLayout:boolean; setRememberLayout:(remember:boolean)=>void; visible:boolean; active:boolean; projectSelection?:ProjectSelection; }
export interface SnapshotEntry { activity?:import('./activity.mjs').Activity;  repo:string; status:'ok'|'stale'|'unavailable'; fetchedAt?:string; stars?:number; release?:string|null; commit?:{sha:string;message:string;date:string;url:string}|null; }
export interface Snapshot { generatedAt:string|null; entries:SnapshotEntry[]; }
