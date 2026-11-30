import type {AppDefinition,ProjectDefinition} from '../core/contracts';
import projectsData from './projects.json';
export const projects: ProjectDefinition[] = projectsData.map(({status,cover,...project}):ProjectDefinition=>{
  if(status!==undefined&&status!=='demo'&&status!=='source')throw new Error('Invalid project status: '+project.id);
  if(cover!==undefined&&cover!=='physvis-overview')throw new Error('Invalid project cover: '+project.id);
  return {...project,status,cover};
});
export const apps: AppDefinition[] = [
  {id:'workbench',name:'Workbench',subtitle:'Engineering workspace',icon:'grid',color:'orange',mode:'native',width:880,height:710,dock:true},
  {id:'explorer',name:'Projects',subtitle:'Project Explorer',icon:'folder',color:'gold',mode:'native',width:800,height:550,dock:true},
  {id:'physvis',name:'PhysVis',subtitle:'Scientific simulation',icon:'flask',color:'violet',mode:'embed',width:1060,height:680,dock:true,url:'https://zhangjszs.github.io/physical-modelvis/'},
  {id:'notebook',name:'Notebook',subtitle:'Architecture & notes',icon:'note',color:'blue',mode:'content',width:740,height:610,dock:true},
  {id:'terminal',name:'Terminal',subtitle:'Workspace commands',icon:'terminal',color:'dark',mode:'native',width:640,height:380,dock:true},
  {id:'settings',name:'Settings',subtitle:'Appearance & system',icon:'settings',color:'grey',mode:'native',width:570,height:470,dock:true},
  {id:'homepage',name:'Homepage',subtitle:'Original personal website',icon:'globe',color:'blue',mode:'external',width:640,height:480,url:'https://zhangjszs.github.io/'}
];
export const appById = (id:string) => apps.find(a=>a.id===id);
export function validateRegistry(){
  if(new Set(apps.map(a=>a.id)).size!==apps.length || new Set(projects.map(p=>p.id)).size!==projects.length) throw new Error('Duplicate registry ID');
  for(const a of apps){if(!/^[a-z0-9-]+$/.test(a.id)) throw new Error('Invalid app ID');if((a.mode==='embed'||a.mode==='external')&&(!a.url||new URL(a.url).protocol!=='https:'))throw new Error('Invalid external URL');}
  for(const p of projects){if(p.appId&&!appById(p.appId))throw new Error('Unknown project app: '+p.appId);if(new URL(p.url).protocol!=='https:')throw new Error('Invalid project URL');}
}
validateRegistry();
