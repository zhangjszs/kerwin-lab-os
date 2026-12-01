import type {AppDefinition,ContentAppId} from './contracts';
import type {LabRegistry} from './lab';
import {labTitle,labNeighbors} from './lab';
import type {VirtualTree} from './virtual-files';
import {isPublicHTTPS} from './showcase';

export const assistantScopes=['all','projects','notes','files','apps','knowledge'] as const;
export type AssistantScope=typeof assistantScopes[number];
export type AssistantTarget={type:'app';id:string}|{type:'content';app:ContentAppId;id:string};
export interface AssistantRecord{
 id:string; scope:Exclude<AssistantScope,'all'>; title:string; summary?:string; aliases:readonly string[]; tags:readonly string[]; sources:readonly string[]; target:AssistantTarget;
 localizedTitle?:string; localizedSummary?:string;
}
export interface AssistantMatch{record:AssistantRecord;score:number;reason:'title'|'tags'|'description'}
export interface AssistantIntent{mode:'search'|'open'|'recommend';scope:AssistantScope;query:string}
type Translate=(text:string)=>string;
const identity:Translate=s=>s;
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const registrySource='https://github.com/zhangjszs/kerwin-lab-os/blob/main/src/registry/';
const sources=(values:readonly string[])=>[...new Set(values.filter(isPublicHTTPS))];

export function buildAssistantIndex(registry:LabRegistry,tree:VirtualTree,apps:readonly AppDefinition[],t:Translate=identity):AssistantRecord[]{
 const nodes=registry.nodes.map((node):AssistantRecord=>{
  const related=labNeighbors(registry,node.id);
  return {id:node.id,scope:node.kind==='project'?'projects':node.kind==='note'?'notes':'knowledge',title:labTitle(node),localizedTitle:labTitle(node,t),summary:node.summary,localizedSummary:node.summary?t(node.summary):undefined,
   aliases:[node.id,node.id.slice(node.kind.length+1)],tags:[...(node.tags??[]),...related.filter(n=>n.kind==='skill').map(n=>n.title)],sources:sources(node.sources),
   target:node.target?{type:'content',...node.target}:{type:'content',app:'graph',id:node.id}};
 });
 const files=[...tree.values()].map((entry):AssistantRecord=>({
  id:'file:'+entry.path,scope:'files',title:entry.node?labTitle(entry.node):entry.title,localizedTitle:entry.node?labTitle(entry.node,t):t(entry.title),
  summary:entry.path,aliases:[entry.path,entry.name],tags:entry.node?.tags??[],sources:sources(entry.sources?.length?entry.sources:[registrySource+'lab.ts']),
  target:{type:'content',app:'files',id:entry.path}
 }));
 const applications=apps.map((app):AssistantRecord=>({id:'app:'+app.id,scope:'apps',title:app.name,localizedTitle:t(app.name),summary:app.subtitle,localizedSummary:t(app.subtitle),aliases:[app.id],tags:[],sources:[registrySource+'apps.ts'],target:{type:'app',id:app.id}}));
 return [...nodes,...files,...applications];
}

export function parseAssistantIntent(input:string,scope:AssistantScope='all',t:Translate=identity):AssistantIntent{
 if(input.length>512)return {mode:'search',scope,query:''};
 const trimmed=input.normalize('NFKC').trim();
 const prefixes:[string,AssistantIntent['mode'],AssistantScope][]=[
  ['Recommend projects','recommend','projects'],['Find projects','search','projects'],['Find notes','search','notes'],['Find files','search','files'],['Find apps','search','apps'],['What is','search','all'],['Open','open','all']
 ];
 for(const [key,mode,targetScope] of prefixes){
  for(const rawPrefix of new Set([key,t(key)])){
   const prefix=rawPrefix.normalize('NFKC');
   if(!trimmed.toLowerCase().startsWith(prefix.toLowerCase()))continue;
   const remainder=trimmed.slice(prefix.length);
   if(remainder&&!/^[\s:]/.test(remainder)&&!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]$/u.test(prefix))continue;
   return {mode,scope:targetScope,query:remainder.replace(/^[\s:]+/,'').replace(/[?？]+$/,'').trim()};
  }
 }
 return {mode:'search',scope,query:trimmed.replace(/[?？]+$/,'').trim()};
}

export function searchAssistant(index:readonly AssistantRecord[],intent:AssistantIntent):AssistantMatch[]{
 const query=normalize(intent.query);if(!query)return [];
 const terms=query.split(' ');
 const results:AssistantMatch[]=[];
 for(const record of index){
  if(intent.scope!=='all'&&record.scope!==intent.scope)continue;
  const titles=[record.title,record.localizedTitle??'',...record.aliases].map(normalize);
  const tags=record.tags.map(normalize);
  const descriptions=[record.summary??'',record.localizedSummary??''].map(normalize);
  const exact=titles.includes(query);
  // A navigation command only offers exact registered destinations; never runs arbitrary commands.
  if(intent.mode==='open'&&!exact)continue;
  const all=[...titles,...tags,...descriptions].join(' ');
  if(!exact&&!terms.every(term=>all.includes(term)))continue;
  const titleMatch=exact||terms.every(term=>titles.some(value=>value.includes(term)));
  const tagMatch=terms.every(term=>tags.some(value=>value.includes(term)));
  const score=exact?100:titleMatch?70:tagMatch?50:30;
  results.push({record,score,reason:titleMatch?'title':tagMatch?'tags':'description'});
 }
 return results.sort((a,b)=>b.score-a.score||a.record.id.localeCompare(b.record.id)).slice(0,12);
}

export function isAssistantTargetAllowed(target:AssistantTarget,registry:LabRegistry,tree:VirtualTree,apps:readonly AppDefinition[]):boolean{
 if(target.type==='app')return apps.some(a=>a.id===target.id);
 if(target.app==='files')return tree.has(target.id);
 if(target.app==='graph')return registry.nodes.some(n=>n.id===target.id);
 return registry.nodes.some(n=>n.target?.app===target.app&&n.target.id===target.id);
}
