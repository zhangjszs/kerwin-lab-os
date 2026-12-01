import {APP_VERSION} from './version';
import { appById, apps, projects } from '../registry/apps';
import type {Theme,WallpaperChoice} from './contracts';
import {searchWorkspace} from './search';
import {virtualFiles} from '../registry/lab';
import {resolveVirtualPath,virtualChildren,virtualText} from './virtual-files';
export type CommandResult={text:string;open?:string;clear?:boolean;theme?:Theme;wallpaper?:WallpaperChoice;cwd?:string;content?:{app:'files';id:string};readNote?:string};
export function executeCommand(input:string,cwd='/'):CommandResult{
  const [verb,...args]=input.trim().split(/\s+/);const command=verb.toLowerCase(),raw=args.join(' '),arg=raw.toLowerCase();
  switch(command){
    case '':return {text:''};
    case 'help':return {text:'help · pwd · ls [path] · cd [path] · cat <path> · ls apps · ls projects · open <app-id|path> · find <query> · theme light|dark · wallpaper resolute|aubergine|dune · about · clear'};
    case 'pwd':return {text:cwd};
    case 'ls':{
     if(arg==='projects')return {text:projects.map(p=>p.id).join('  ')};
     if(arg==='apps')return {text:apps.map(a=>a.id).join('  ')};
     const entry=resolveVirtualPath(virtualFiles,cwd,raw||'.');
     return {text:!entry?'Virtual path not found.':entry.kind==='directory'?virtualChildren(virtualFiles,entry.path).map(e=>e.name+(e.kind==='directory'?'/':'')).join('  '):entry.name};
    }
    case 'cd':{const entry=resolveVirtualPath(virtualFiles,cwd,raw||'/');return entry?.kind==='directory'?{text:entry.path,cwd:entry.path}:{text:'Virtual directory not found.'};}
    case 'cat':{const entry=raw&&resolveVirtualPath(virtualFiles,cwd,raw);if(!entry)return {text:'Virtual path not found.'};if(entry.noteId)return {text:'',readNote:entry.noteId};return {text:virtualText(entry)??'Not a readable text resource.'};}
    case 'open':{
     if(appById(arg))return {text:'Opening '+appById(arg)!.name+'…',open:arg};
     const entry=raw&&resolveVirtualPath(virtualFiles,cwd,raw);return entry?{text:'Opening '+entry.path+'…',content:{app:'files',id:entry.path}}:{text:'Unknown app or virtual path.'};
    }
    case 'find':{
      if(!arg)return {text:'Usage: find <query>'};
      const result=searchWorkspace(arg,apps,projects);
      return {text:[...result.apps.map(a=>'App: '+a.id+' — '+a.name),...result.projects.map(p=>'Project: '+p.name+' — '+p.url)].join('\n')||'No matches.'};
    }
    case 'theme':return arg==='light'||arg==='dark'?{text:'Appearance: '+arg,theme:arg}:{text:'Usage: theme light | dark'};
    case 'wallpaper':return arg==='resolute'||arg==='aubergine'||arg==='dune'?{text:'Wallpaper: '+arg,wallpaper:arg}:{text:'Usage: wallpaper resolute | aubergine | dune'};
    case 'about':return {text:'Kerwin Lab OS v'+APP_VERSION+' · Public browser workspace. No shell or remote execution.'};
    case 'clear':return {text:'',clear:true};
    default:return {text:'Unknown command. Type help.'};
  }
}
