import {useLanguage} from '../core/i18n';
import React from 'react';
import Architecture from '../content/architecture.mdx';
import Physics from '../content/physics.mdx';
import Robotics from '../content/robotics.mdx';
import {notes} from '../registry/notes';
import type {AppContext} from '../core/contracts';
import {contentHref} from '../registry/lab';
import {Icon} from '../design-system/Icon';
const documents={architecture:Architecture,physics:Physics,robotics:Robotics};
const localizedDocuments=import.meta.glob<{default:typeof Architecture}>('../content/*.*.mdx');
function NoteLink(props:React.AnchorHTMLAttributes<HTMLAnchorElement>){const href=props.href??'';try{const url=new URL(href);if(url.protocol==='https:'&&!url.username&&!url.password)return <a {...props} href={href} target="_blank" rel="noopener noreferrer"/>}catch{}return <span>{props.children}</span>}
export default function Notebook({contentSelection,openContent}:AppContext){
 const {t,language}=useLanguage();
 const [query,setQuery]=React.useState(''),[category,setCategory]=React.useState('All notes'),[selected,setSelected]=React.useState<string>(contentSelection?.id??'architecture'),[tag,setTag]=React.useState('All tags');
 React.useEffect(()=>{if(contentSelection&&contentSelection.id!==selected){setSelected(contentSelection.id);setQuery('');setCategory('All notes');setTag('All tags')}},[contentSelection]);
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=notes.filter(note=>(category==='All notes'||category===note.category)&&(tag==='All tags'||(note.tags as readonly string[]).includes(tag))&&words.every(word=>[note.title,note.category,note.summary,...note.tags,t(note.title),t(note.category),t(note.summary)].join(' ').toLowerCase().includes(word)));
 const note=matches.find(n=>n.id===selected)??matches[0];
 const documentKey=note?language+':'+note.id:'';
 const [localized,setLocalized]=React.useState<{key:string;component?:typeof Architecture;failed?:boolean}|null>(null);
 React.useEffect(()=>{
  if(!note||language==='en')return;
  let active=true;const loader=localizedDocuments['../content/'+note.id+'.'+language+'.mdx'];
  if(!loader){setLocalized({key:documentKey,failed:true});return}
  loader().then(module=>{if(active)setLocalized({key:documentKey,component:module.default})}).catch(()=>{if(active)setLocalized({key:documentKey,failed:true})});
  return()=>{active=false};
 },[documentKey,language,note]);
 const translated=localized?.key===documentKey?localized:null;
 const fallback=language!=='en'&&translated?.failed;
 const Document=note?(language==='en'||fallback?documents[note.id]:translated?.component):null;
 const reading=React.useRef<HTMLDivElement>(null),[sections,setSections]=React.useState<{id:string;label:string}[]>([]);
 React.useLayoutEffect(()=>{const headings=Array.from(reading.current?.querySelectorAll('h2,h3')??[]);setSections(headings.map((heading,index)=>{const id='note-'+note?.id+'-section-'+(index+1);heading.id=id;return {id,label:heading.textContent??''}}))},[documentKey,Document]);
 return <div className="notebook-workspace"><aside className="notebook-library"><span className="eyebrow">{t("Notebook library")}</span><label className="search"><Icon name="search" size={16}/><input aria-label={t("Search notes")} placeholder={t("Search notes…")} value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="note-filter">{t("Category")}<select aria-label={t("Note category")} value={category} onChange={e=>setCategory(e.target.value)}>{['All notes',...new Set(notes.map(n=>n.category))].map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label><label className="note-filter">{t('Tag')}<select aria-label={t('Tag')} value={tag} onChange={e=>setTag(e.target.value)}>{['All tags',...new Set(notes.flatMap(n=>[...n.tags]))].map(value=><option key={value} value={value}>{value==='All tags'?t(value):value}</option>)}</select></label><div className="note-list">{matches.map(n=><button key={n.id} aria-pressed={note?.id===n.id} className={note?.id===n.id?'selected':''} onClick={()=>{setSelected(n.id);openContent('notebook',n.id)}}><strong>{t(n.title)}</strong><small>{t(n.category)}</small></button>)}</div>{sections.length>0&&<nav aria-label={t('Contents')}><strong>{t('Contents')}</strong><div className="note-list">{sections.map(section=><button key={section.id} onClick={()=>reading.current?.querySelector('#'+section.id)?.scrollIntoView({block:'start'})}>{section.label}</button>)}</div></nav>}</aside><div className="notebook-reading">{note?<article className="notebook"><span className="eyebrow">{t(note.category)}</span> <a href={contentHref('notebook',note.id)} target="_blank" rel="noopener noreferrer">{t('Direct link')}</a>{fallback&&<p className="muted" role="status">{t('This article is shown in English because a translation is not yet available.')}</p>}{Document?<div ref={reading} lang={fallback?'en':language}><Document components={{a:NoteLink}}/></div>:<p className="muted" role="status">{t('Language is loading…')}</p>}<footer className="app-footer">{t("Engineering reference")}</footer></article>:<p className="empty">{t("No matching notes.")}</p>}</div></div>
}
