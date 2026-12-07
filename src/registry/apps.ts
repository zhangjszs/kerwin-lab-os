import type {AppDefinition,ProjectDefinition,IconName} from '../core/contracts';
import projectsData from './projects.json';
import type {ProjectMedia} from '../core/contracts';
import {getProjectActions,isPublicHTTPS,resolveProjectEmbed,PUBLIC_OS_ORIGIN} from '../core/showcase';
import {validateEmbedApprovals} from '../core/embed-policy';
import {embedApprovals} from './embed-approvals';
type RawProject=Omit<ProjectDefinition,'showcaseType'|'media'|'url'>&{showcaseType:string;media?:Omit<ProjectMedia,'kind'>&{kind:string}};
export function parseProject(row:RawProject):ProjectDefinition{
 const {showcaseType,media,...project}=row;
 if(!['live-web','data-report','engineering-case'].includes(showcaseType))throw Error('Invalid showcase type: '+project.id);
 if(!/^[a-z0-9-]+$/.test(project.id)||!/^[\w.-]+\/[\w.-]+$/.test(project.repo))throw Error('Invalid project ID or repository: '+project.id);
 for(const url of [project.demoUrl,project.reportUrl,project.embedUrl,project.reference,media?.source])if(url!==undefined&&!isPublicHTTPS(url))throw Error('Invalid public project URL: '+project.id);
 if(showcaseType==='live-web'&&!project.demoUrl)throw Error('Live website requires demoUrl: '+project.id);
 if(showcaseType!=='data-report'&&project.reportUrl)throw Error('Report URL is only for data-report: '+project.id);
 if(showcaseType==='engineering-case'&&(project.demoUrl||project.embedUrl))throw Error('Engineering case uses source-first delivery: '+project.id);
 let normalized:ProjectMedia|undefined;
 if(media){const {kind,...rest}=media;
  if((kind!=='screenshot'&&kind!=='diagram')||!/^[a-z0-9-]+\.(png|jpg|jpeg|webp)$/.test(rest.file)||!rest.alt.trim()||!Number.isInteger(rest.width)||rest.width<=0||!Number.isInteger(rest.height)||rest.height<=0)throw Error('Invalid project media: '+project.id);
  if(rest.captureText&&(showcaseType!=='live-web'||kind!=='screenshot'||rest.source!==project.demoUrl||rest.width!==1440||rest.height!==900))throw Error('Capture requires public live website: '+project.id);
  normalized={...rest,kind};
 }
 const type=showcaseType as ProjectDefinition['showcaseType'];
 const result:ProjectDefinition={...project,showcaseType:type,media:normalized,url:getProjectActions({...project,showcaseType:type})[0].href};
 if(project.embedUrl&&!resolveProjectEmbed(result,PUBLIC_OS_ORIGIN))throw Error('Invalid independent embed origin: '+project.id);
 return result;
}
export const projects:ProjectDefinition[]=projectsData.map(parseProject);
const projectAppIcons:Partial<Record<string,IconName>>={ros2:'robotics',guidance:'guidance',weibo:'analytics'};
export const apps: AppDefinition[] = [
  {id:'workbench',name:'Workbench',subtitle:'Engineering workspace',icon:'grid',color:'#e95420',mode:'native',width:880,height:710,dock:true},
  {id:'explorer',name:'Projects',subtitle:'Project Explorer',icon:'folder',color:'#d1a23a',mode:'native',width:800,height:550,dock:true},
  {id:'physvis',name:'PhysVis',subtitle:'Scientific simulation',icon:'flask',color:'#69559b',mode:'embed',width:1060,height:680,dock:true,url:'https://zhangjszs.github.io/physical-modelvis/'},
  {id:'notebook',name:'Notebook',subtitle:'Architecture & notes',icon:'note',color:'#2563eb',mode:'content',width:740,height:610,dock:true},
  {id:'terminal',name:'Terminal',subtitle:'Workspace commands',icon:'terminal',color:'#242424',mode:'native',width:640,height:380,dock:true},
  {id:'settings',name:'Settings',subtitle:'Appearance & system',icon:'settings',color:'#666666',mode:'native',width:570,height:470,dock:true},
  {id:'contacts',name:'Contacts',subtitle:'Public contact links',icon:'contacts',color:'#ca663d',mode:'native',width:520,height:560},
  {id:'calculator',name:'Calculator',subtitle:'Local arithmetic',icon:'calculator',color:'#438e88',mode:'native',width:360,height:520},
  {id:'texteditor',name:'Text Editor',subtitle:'Local text drafts',icon:'texteditor',color:'#397ba7',mode:'native',width:680,height:560},
  {id:'systemmonitor',name:'System Monitor',subtitle:'Browser and window metrics',icon:'systemmonitor',color:'#3d8391',mode:'native',width:700,height:640},
  {id:'clocks',name:'Clocks',subtitle:'World time and timers',icon:'clocks',color:'#4b729a',mode:'native',width:520,height:680},
  {id:'imageviewer',name:'Image Viewer',subtitle:'Local image preview',icon:'imageviewer',color:'#8e6eac',mode:'native',width:780,height:620},
  {id:'documentviewer',name:'Document Viewer',subtitle:'Local PDF documents',icon:'documentviewer',color:'#ba5147',mode:'native',width:600,height:500},
  {id:'softwarecenter',name:'Software Center',subtitle:'Application catalog and Dock',icon:'softwarecenter',color:'#ca7036',mode:'native',width:860,height:680},
  {id:'notifications',name:'Notifications',subtitle:'Local session event center',icon:'notifications',color:'#b08440',mode:'native',width:580,height:620},
  {id:'engineeringcalc',name:'Engineering Calculator',subtitle:'Matrix vector and unit tools',icon:'engineeringcalc',color:'#437c79',mode:'native',width:640,height:620},
  {id:'codeeditor',name:'Code Editor',subtitle:'Local source editing and preview',icon:'codeeditor',color:'#456da6',mode:'native',width:980,height:740},
  {id:'homepage',name:'Homepage',subtitle:'Original personal website',icon:'globe',color:'#2563eb',mode:'external',width:640,height:480,url:'https://zhangjszs.github.io/'},
  {id:'graph',name:'Knowledge Graph',subtitle:'Engineering relationships',icon:'graph',color:'#69559b',mode:'native',width:1100,height:720},
  {id:'mission',name:'Mission Control',subtitle:'Public engineering activity',icon:'mission',color:'#2563eb',mode:'native',width:1080,height:730},
  {id:'journey',name:'Journey',subtitle:'Engineering timeline',icon:'journey',color:'#e95420',mode:'native',width:1000,height:710},
  {id:'files',name:'Files',subtitle:'Read-only virtual resources',icon:'files',color:'#d1a23a',mode:'native',width:980,height:690},
  {id:'assistant',name:'Lab Assistant',subtitle:'Local knowledge and navigation',icon:'assistant',color:'#69559b',mode:'native',width:920,height:690},
  {id:'playground',name:'Playground',subtitle:'Interactive engineering experiments',icon:'playground',color:'#e95420',mode:'native',width:980,height:740},
  {id:'huatlab',name:'HUAT Labwork',subtitle:'Win7 course archive',icon:'huatlab',color:'#35738e',mode:'native',width:650,height:455},
  {id:'perception',name:'Driving Perception',subtitle:'FSAC track and cone simulation',icon:'perception',color:'#527430',mode:'native',width:1000,height:770},
  {id:'engineeringlab',name:'Engineering Lab',subtitle:'Research and reproducible evidence',icon:'engineeringlab',color:'#2563eb',mode:'native',width:1100,height:760},
  ...projects.filter(p=>p.appId&&p.appId!=='physvis').map((p):AppDefinition=>({id:p.appId!,name:p.name,subtitle:p.subtitle,icon:projectAppIcons[p.appId!]??(p.category==='Robotics'?'flask':p.category==='Data'?'folder':'globe'),color:p.color,mode:'project',width:920,height:680}))
];
export const appById = (id:string) => apps.find(a=>a.id===id);
export function validateRegistry(){
  validateEmbedApprovals(projects,embedApprovals);
  if(new Set(apps.map(a=>a.id)).size!==apps.length || new Set(projects.map(p=>p.id)).size!==projects.length) throw new Error('Duplicate registry ID');
  for(const a of apps){if(!/^[a-z0-9-]+$/.test(a.id)) throw new Error('Invalid app ID');if(!/^#[0-9a-f]{6}$/i.test(a.color))throw new Error('Invalid app color: '+a.id);if((a.mode==='embed'||a.mode==='external')&&(!a.url||new URL(a.url).protocol!=='https:'))throw new Error('Invalid external URL');}
  for(const p of projects){if(p.appId&&!['project','embed'].includes(appById(p.appId)?.mode??''))throw Error('Invalid project app: '+p.appId);if(p.embedUrl&&(!p.appId||appById(p.appId)?.mode!=='embed'))throw Error('Embed opt-in requires registered embed app: '+p.id);}
  for(const a of apps.filter(a=>a.mode==='embed'||a.mode==='project'))if(projects.filter(p=>p.appId===a.id).length!==1)throw Error('Expected exactly one project for app: '+a.id);
}
validateRegistry();
