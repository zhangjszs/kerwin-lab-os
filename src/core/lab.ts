import type {ProjectDefinition} from './contracts';
import {getProjectActions,isPublicHTTPS} from './showcase';
export const labKinds=['project','skill','note','research','resource','experiment','milestone'] as const;
export type LabKind=typeof labKinds[number];
export interface LabNode {
 id:string; kind:LabKind; title:string; summary?:string; sources:readonly string[];
 target?:{app:'explorer'|'notebook'|'playground';id:string}; tags?:readonly string[];
 resource?:{ownerTitle:string;label:string};
}
export interface LabEdge {from:string;to:string;relation:'technology'|'documentation'|'resource'|'research'|'evidence'}
export interface LabRegistry {nodes:readonly LabNode[];edges:readonly LabEdge[]}
interface NoteInput {id:string;title:string;category:string;summary:string;tags:readonly string[];projectIds:readonly string[]}
interface InterestInput {id:string;title:string;description:string;tags:readonly string[]}
const tagId=(tag:string)=>'skill:'+encodeURIComponent(tag.trim().toLowerCase());
const resourceId=(url:string)=>'resource:'+encodeURIComponent(url);
export function validateLabRegistry(registry:LabRegistry):void{
 const ids=new Set<string>();
 for(const node of registry.nodes){
  if(!labKinds.includes(node.kind)||!node.id.startsWith(node.kind+':')||node.id.length<=node.kind.length+1||ids.has(node.id)||!node.title.trim()||!node.sources.length||node.sources.some(url=>!isPublicHTTPS(url)))throw Error('Invalid Lab node: '+node.id);
  if(node.target&&((node.kind==='project'&&node.target.app==='explorer'&&node.id==='project:'+node.target.id)||(node.kind==='note'&&node.target.app==='notebook'&&node.id==='note:'+node.target.id)||(node.kind==='experiment'&&node.target.app==='playground'&&node.id==='experiment:'+node.target.id))===false)throw Error('Invalid Lab target: '+node.id);
  ids.add(node.id);
 }
 const edges=new Set<string>();
 for(const edge of registry.edges){
  const key=JSON.stringify([edge.from,edge.to,edge.relation]);
  if(edge.from===edge.to||!ids.has(edge.from)||!ids.has(edge.to)||edges.has(key)||!['technology','documentation','resource','research','evidence'].includes(edge.relation))throw Error('Invalid Lab edge: '+key);
  edges.add(key);
 }
}
export function buildLabRegistry(projects:readonly ProjectDefinition[],notes:readonly NoteInput[],interests:readonly InterestInput[],profileSource:string,notesSource:string,extra:LabRegistry={nodes:[],edges:[]}):LabRegistry{
 const nodes=new Map<string,LabNode>(),edges=new Map<string,LabEdge>();
 const add=(node:LabNode)=>{if(nodes.has(node.id))throw Error('Duplicate Lab node: '+node.id);nodes.set(node.id,node)};
 const link=(from:string,to:string,relation:LabEdge['relation'])=>{const edge={from,to,relation};edges.set(JSON.stringify([from,to,relation]),edge)};
 function technology(parent:string,tag:string,source:string){
  if(!tag.trim())throw Error('Empty technology tag');
  const id=tagId(tag),previous=nodes.get(id);
  if(previous)nodes.set(id,{...previous,sources:[...new Set([...previous.sources,source])]});
  else add({id,kind:'skill',title:tag,sources:[source]});
  link(parent,id,'technology');
 }
 function resource(parent:string,url:string,ownerTitle:string,label:string){
  const id=resourceId(url);if(!nodes.has(id))add({id,kind:'resource',title:ownerTitle+' · '+label,sources:[url],resource:{ownerTitle,label}});
  link(parent,id,'resource');
 }
 for(const p of projects){
  const id='project:'+p.id,source='https://github.com/'+p.repo;
  add({id,kind:'project',title:p.name,summary:p.description,sources:[...new Set([source,p.reference??source])],tags:p.tags,target:{app:'explorer',id:p.id}});
  for(const tag of p.tags)technology(id,tag,source);
  for(const action of getProjectActions(p))resource(id,action.href,p.name,action.label);
  if(p.reference)resource(id,p.reference,p.name,'Source');
 }
 for(const n of notes){
  const id='note:'+n.id,source=notesSource+n.id+'.mdx';
  add({id,kind:'note',title:n.title,summary:n.summary,sources:[source],tags:n.tags,target:{app:'notebook',id:n.id}});
  for(const tag of n.tags)technology(id,tag,source);
  for(const p of n.projectIds)link(id,'project:'+p,'documentation');
 }
 for(const i of interests){
  const id='research:'+i.id;
  add({id,kind:'research',title:i.title,summary:i.description,sources:[profileSource],tags:i.tags});
  for(const tag of i.tags)technology(id,tag,profileSource);
 }
 for(const node of extra.nodes)add(node);
 for(const e of extra.edges)link(e.from,e.to,e.relation);
 const registry={nodes:[...nodes.values()],edges:[...edges.values()]};
 validateLabRegistry(registry);return registry;
}
export function labTitle(node:LabNode,translate:(s:string)=>string=s=>s):string{
 return node.resource?translate(node.resource.ownerTitle)+' · '+translate(node.resource.label):translate(node.title);
}
export function filterLabNodes(registry:LabRegistry,query:string,kind:LabKind|'all',translate:(s:string)=>string=s=>s){
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return registry.nodes.filter(n=>(kind==='all'||n.kind===kind)&&words.every(word=>[n.id,n.title,labTitle(n,translate),n.summary??'',translate(n.summary??''),...(n.tags??[])].join(' ').toLowerCase().includes(word)));
}
export function labNeighbors(registry:LabRegistry,id:string){
 const ids=new Set(registry.edges.flatMap(e=>e.from===id?[e.to]:e.to===id?[e.from]:[]));
 return registry.nodes.filter(n=>ids.has(n.id));
}
