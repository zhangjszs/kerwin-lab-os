import React from 'react';
import type {AppContext} from '../core/contracts';
import {assistantScopes,buildAssistantIndex,parseAssistantIntent,searchAssistant,isAssistantTargetAllowed,type AssistantScope,type AssistantTarget} from '../core/assistant';
import {apps} from '../registry/apps';
import {labRegistry,virtualFiles} from '../registry/lab';
import {useLanguage} from '../core/i18n';
import {Icon} from '../design-system/Icon';
import './lab-assistant.css';

const scopeLabels:Record<AssistantScope,string>={all:'All resources',projects:'Projects',notes:'Notes',files:'Files',apps:'Apps',knowledge:'Knowledge'};
const examples=[['Recommend projects','LiDAR'],['Find notes','SimulationResult'],['What is','PhysVis'],['Open','/notes/physics.mdx']] as const;
type Query={id:number;text:string;scope:AssistantScope};
export default function LabAssistant({openApp,openContent}:AppContext){
 const {t,language}=useLanguage();
 const [input,setInput]=React.useState(''),[scope,setScope]=React.useState<AssistantScope>('all'),[query,setQuery]=React.useState<Query|null>(null),[history,setHistory]=React.useState<Query[]>([]);
 const nextId=React.useRef(0),inputRef=React.useRef<HTMLInputElement>(null);
 const index=React.useMemo(()=>buildAssistantIndex(labRegistry,virtualFiles,apps,t),[language]);
 const intent=query?parseAssistantIntent(query.text,query.scope,t):null;
 const results=intent?searchAssistant(index,intent):[];
 const submit=(text:string,selectedScope=scope)=>{
  const trimmed=text.trim();if(!trimmed||trimmed.length>512)return;
  const item={id:++nextId.current,text:trimmed,scope:selectedScope};
  setQuery(item);setHistory(h=>[item,...h.filter(q=>q.text!==item.text||q.scope!==item.scope)].slice(0,10));setInput(trimmed);
 };
 const activate=(target:AssistantTarget)=>{
  if(!isAssistantTargetAllowed(target,labRegistry,virtualFiles,apps))return;
  if(target.type==='app')openApp(target.id);else openContent(target.app,target.id);
 };
 const exampleText=(prefix:string,term:string)=>t(prefix)+': '+term;
 return <div className="lab-assistant">
  <header><span className="eyebrow">{t('Local knowledge and navigation')}</span><h2>{t('Lab Assistant')}</h2><p className="muted">{t('Search registered public resources. This is a local rule-based assistant, not generative AI.')}</p></header>
  <form className="assistant-form" onSubmit={e=>{e.preventDefault();submit(input)}}>
   <label className="search"><Icon name="search"/><input ref={inputRef} aria-label={t('Ask Lab Assistant')} placeholder={t('Search by topic or registered destination…')} value={input} maxLength={512} onChange={e=>setInput(e.target.value)}/></label>
   <select aria-label={t('Search scope')} value={scope} onChange={e=>setScope(e.target.value as AssistantScope)}>{assistantScopes.map(s=><option value={s} key={s}>{t(scopeLabels[s])}</option>)}</select>
   <button className="primary" type="submit" disabled={!input.trim()}>{t('Search')}</button>
  </form>
  <div className="assistant-examples"><span className="muted tiny">{t('Try an example')}</span>{examples.map(([prefix,term])=><button key={prefix} className="quiet" onClick={()=>submit(exampleText(prefix,term),'all')}>{exampleText(prefix,term)}</button>)}</div>
  {query?<section className="assistant-results" aria-label={t('Search results')}>
   <header className="section-title"><h3>{t('Search results')}</h3><span className="muted tiny" role="status">{t('{count} matching resources',{count:results.length})}</span></header>
   <p className="muted tiny">{intent?.mode==='open'?t('Select a registered destination to open it.'):intent?.mode==='recommend'?t('Recommendations are based on registered project metadata.'):t('Results are based on titles, tags and registered descriptions.')}</p>
   {!results.length?<p className="assistant-empty" role="status">{t('No matching public resource. Try a project name, technology, note or virtual path.')}</p>:results.map(({record,reason})=><article className="assistant-result" key={record.id} data-resource-id={record.id}>
    <header className="section-title"><h4>{record.localizedTitle??record.title}</h4><span className="eyebrow">{t(scopeLabels[record.scope])}</span></header>
    {record.summary&&<p>{record.localizedSummary??record.summary}</p>}
    <p className="muted tiny">{t(reason==='title'?'Matched name or identifier':reason==='tags'?'Matched technology tags':'Matched registered description')}</p>
    {!!record.tags.length&&<div className="tags">{[...new Set(record.tags)].map(tag=><span key={tag}>{tag}</span>)}</div>}
    <div className="assistant-result-actions"><button className="primary" onClick={()=>activate(record.target)}>{t('Open in OS')} <Icon name="arrow" size={14}/></button>{record.sources.map((source,i)=><a key={source} href={source} target="_blank" rel="noopener noreferrer">{t('Source')} {record.sources.length>1?i+1:''}<Icon name="external" size={13}/></a>)}</div>
   </article>)}
  </section>:<section className="assistant-empty"><p>{t('Explore projects, technical notes, files and related engineering topics. Use explicit Open commands for exact destinations.')}</p></section>}
  {!!history.length&&<section className="assistant-history"><header className="section-title"><h3>{t('Session history')}</h3><button className="quiet" onClick={()=>{setHistory([]);setQuery(null);setInput('');inputRef.current?.focus()}}>{t('Clear history')}</button></header><div className="assistant-examples">{history.map(item=><button className="quiet" key={item.id} onClick={()=>{setQuery(item);setScope(item.scope);setInput(item.text)}}>{item.text}</button>)}</div></section>}
  <footer className="muted tiny">{t('Queries stay in this window. No external AI requests, private data or shell execution.')}</footer>
 </div>;
}
