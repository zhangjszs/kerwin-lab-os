import { appById, apps, projects } from '../registry/apps';
export type CommandResult={text:string;open?:string;clear?:boolean};
export function executeCommand(input:string):CommandResult{
  const [command,...args]=input.trim().toLowerCase().split(/\s+/);const arg=args.join(' ');
  switch(command){
    case '':return {text:''};
    case 'help':return {text:'help · ls apps · ls projects · open <app-id> · about · clear'};
    case 'ls':return {text:arg==='projects'?projects.map(p=>p.id).join('  '):arg==='apps'||!arg?apps.map(a=>a.id).join('  '):'Usage: ls apps | ls projects'};
    case 'open':return appById(arg)?{text:'Opening '+appById(arg)!.name+'…',open:arg}:{text:'Unknown app. Try ls apps.'};
    case 'about':return {text:'Kerwin Lab OS v0.1.0 · Public browser workspace. No shell or remote execution.'};
    case 'clear':return {text:'',clear:true};
    default:return {text:'Unknown command. Type help.'};
  }
}
