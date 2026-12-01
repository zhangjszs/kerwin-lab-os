import type {LabRegistry,LabNode} from './lab';
import type {ProjectDefinition} from './contracts';
import {isPublicHTTPS} from './showcase';
export type VirtualKind='directory'|'markdown'|'link'|'image';
export interface VirtualEntry {
 path:string; name:string; title:string; kind:VirtualKind; node?:LabNode;
 target?:{app:'explorer'|'notebook'|'graph'|'playground';id:string}; sources?:readonly string[];
 noteId?:string; mediaProjectId?:string;
}
export type VirtualTree=ReadonlyMap<string,VirtualEntry>;
const parent=(path:string)=>path.slice(0,path.lastIndexOf('/'))||'/';
const name=(path:string)=>path.split('/').pop()||'/';
const slug=(value:string)=>encodeURIComponent(value);
const validSegment=(s:string)=>!!s&&s!=='.'&&s!=='..'&&!/[\/\\\x00-\x20\x7f]/.test(s);
export function buildVirtualFiles(registry:LabRegistry,projects:readonly ProjectDefinition[]):VirtualTree{
 const map=new Map<string,VirtualEntry>();
 const add=(path:string,title:string,kind:VirtualKind,extra:Partial<VirtualEntry>={})=>{
  if(map.has(path)||(path!=='/'&&(!path.startsWith('/')||path.slice(1).split('/').some(s=>!validSegment(s))||map.get(parent(path))?.kind!=='directory')))throw Error('Invalid virtual path: '+path);
  map.set(path,{...extra,path,name:name(path),title,kind});
 };
 add('/','Files','directory');
 for(const [dir,title] of [['projects','Projects'],['notes','Notes'],['research','Research'],['skills','Skills'],['resources','Resources'],['media','Media'],['experiments','Experiments']])add('/'+dir,title,'directory');
 for(const node of registry.nodes){
  const key=node.id.slice(node.kind.length+1);
  const extras={node,sources:node.sources,target:node.target??{app:'graph' as const,id:node.id}};
  if(node.kind==='project'){
   const dir='/projects/'+slug(key);add(dir,node.title,'directory',extras);add(dir+'/overview.md',node.title,'markdown',extras);
   const project=projects.find(p=>p.id===key);
   if(project){const source='https://github.com/'+project.repo;add(dir+'/source.url','View GitHub source','link',{sources:[source]});if(project.media){const mediaDir='/media/'+slug(key);add(mediaDir,node.title,'directory');add(mediaDir+'/'+slug(project.media.file),project.media.alt,'image',{mediaProjectId:key,sources:[project.media.source],target:node.target});}}
  }else if(node.kind==='note')add('/notes/'+slug(key)+'.mdx',node.title,'markdown',{...extras,noteId:key});
  else if(node.kind==='experiment')add('/experiments/'+slug(key)+'.md',node.title,'markdown',extras);
  else if(node.kind==='resource')add('/resources/'+slug(key)+'.url',node.title,'link',extras);
  else if(node.kind==='research'||node.kind==='skill')add('/'+(node.kind==='skill'?'skills':'research')+'/'+slug(key)+'.md',node.title,'markdown',extras);
 }
 for(const entry of map.values())if(entry.sources?.some(url=>!isPublicHTTPS(url)))throw Error('Invalid virtual source');
 return map;
}
export function virtualParent(path:string){return parent(path)}
export function resolveVirtualPath(tree:VirtualTree,cwd:string,input:string):VirtualEntry|undefined{
 if(input.length>2048||/[\\\x00-\x20\x7f]/.test(input)||!tree.has(cwd)||tree.get(cwd)?.kind!=='directory')return undefined;
 const parts=input.startsWith('/')?[]:cwd.split('/').filter(Boolean);
 for(const part of input.split('/').filter(Boolean)){
  if(tree.get('/'+parts.join('/'))?.kind!=='directory')return undefined;
  if(part==='.')continue;
  if(part==='..'){if(!parts.length)return undefined;parts.pop();continue;}
  if(!validSegment(part))return undefined;
  parts.push(part);
  if(!tree.has('/'+parts.join('/')))return undefined;
 }
 const result=tree.get('/'+parts.join('/'));
 return input.endsWith('/')&&result?.kind!=='directory'?undefined:result;
}
export function virtualChildren(tree:VirtualTree,path:string){
 if(tree.get(path)?.kind!=='directory')return [];
 return [...tree.values()].filter(e=>e.path!==path&&parent(e.path)===path);
}
export function virtualText(entry:VirtualEntry):string|null{
 if(entry.kind==='directory'||entry.kind==='image'||entry.noteId)return null;
 if(entry.kind==='link')return entry.sources?.join('\n')??'';
 return ['# '+entry.title,entry.node?.summary??'',entry.node?.tags?.join(', ')??'',...(entry.sources??[])].filter(Boolean).join('\n\n');
}
