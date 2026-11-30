import {APP_VERSION} from './version';
import { appById, apps, projects } from '../registry/apps';
import type {Theme,WallpaperChoice} from './contracts';
import {searchWorkspace} from './search';
export type CommandResult={text:string;open?:string;clear?:boolean;theme?:Theme;wallpaper?:WallpaperChoice};
export function executeCommand(input:string):CommandResult{
  const [command,...args]=input.trim().toLowerCase().split(/\s+/);const arg=args.join(' ');
  switch(command){
    case '':return {text:''};
    case 'help':return {text:'help · ls apps · ls projects · open <app-id> · find <query> · theme light|dark · wallpaper resolute|aubergine|dune · about · clear'};
    case 'ls':return {text:arg==='projects'?projects.map(p=>p.id).join('  '):arg==='apps'||!arg?apps.map(a=>a.id).join('  '):'Usage: ls apps | ls projects'};
    case 'open':return appById(arg)?{text:'Opening '+appById(arg)!.name+'…',open:arg}:{text:'Unknown app. Try ls apps.'};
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
