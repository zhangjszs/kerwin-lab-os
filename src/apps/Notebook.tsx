import ArchitectureZh from '../content/architecture.zh-CN.mdx';
import PhysicsZh from '../content/physics.zh-CN.mdx';
import RoboticsZh from '../content/robotics.zh-CN.mdx';
import {useLanguage} from '../core/i18n';
import React from 'react';
import Architecture from '../content/architecture.mdx';
import Physics from '../content/physics.mdx';
import Robotics from '../content/robotics.mdx';
import {notes} from '../registry/notes';
import {Icon} from '../design-system/Icon';
const documents={architecture:Architecture,physics:Physics,robotics:Robotics};
const chineseDocuments={architecture:ArchitectureZh,physics:PhysicsZh,robotics:RoboticsZh};
function NoteLink(props:React.AnchorHTMLAttributes<HTMLAnchorElement>){const href=props.href??'';try{const url=new URL(href);if(url.protocol==='https:'&&!url.username&&!url.password)return <a {...props} href={href} target="_blank" rel="noopener noreferrer"/>}catch{}return <span>{props.children}</span>}
export default function Notebook(){
 const {t,language}=useLanguage();
 const [query,setQuery]=React.useState(''),[category,setCategory]=React.useState('All notes'),[selected,setSelected]=React.useState<string>('architecture');
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=notes.filter(note=>(category==='All notes'||category===note.category)&&words.every(word=>[note.title,note.category,note.summary,...note.tags,t(note.title),t(note.category),t(note.summary)].join(' ').toLowerCase().includes(word)));
 const note=matches.find(n=>n.id===selected)??matches[0];
 const Document=note?(language==='zh-CN'?chineseDocuments:documents)[note.id]:null;
 return <div className="notebook-workspace"><aside className="notebook-library"><span className="eyebrow">{t("Notebook library")}</span><label className="search"><Icon name="search" size={16}/><input aria-label={t("Search notes")} placeholder={t("Search notes…")} value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="note-filter">{t("Category")}<select aria-label={t("Note category")} value={category} onChange={e=>setCategory(e.target.value)}>{['All notes',...new Set(notes.map(n=>n.category))].map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label><div className="note-list">{matches.map(n=><button key={n.id} aria-pressed={note?.id===n.id} className={note?.id===n.id?'selected':''} onClick={()=>setSelected(n.id)}><strong>{t(n.title)}</strong><small>{t(n.category)}</small></button>)}</div></aside><div className="notebook-reading">{note&&Document?<article className="notebook"><span className="eyebrow">{t(note.category)}</span><Document components={{a:NoteLink}}/><footer className="app-footer">{t("Engineering reference")}</footer></article>:<p className="empty">{t("No matching notes.")}</p>}</div></div>
}
