import React from 'react';
import Architecture from '../content/architecture.mdx';
import Physics from '../content/physics.mdx';
import Robotics from '../content/robotics.mdx';
import {notes} from '../registry/notes';
import {Icon} from '../design-system/Icon';
const documents={architecture:Architecture,physics:Physics,robotics:Robotics};
function NoteLink(props:React.AnchorHTMLAttributes<HTMLAnchorElement>){const href=props.href??'';try{const url=new URL(href);if(url.protocol==='https:'&&!url.username&&!url.password)return <a {...props} href={href} target="_blank" rel="noopener noreferrer"/>}catch{}return <span>{props.children}</span>}
export default function Notebook(){
 const [query,setQuery]=React.useState(''),[category,setCategory]=React.useState('All notes'),[selected,setSelected]=React.useState<string>('architecture');
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=notes.filter(note=>(category==='All notes'||category===note.category)&&words.every(word=>[note.title,note.category,note.summary,...note.tags].join(' ').toLowerCase().includes(word)));
 const note=matches.find(n=>n.id===selected)??matches[0];
 const Document=note?documents[note.id]:null;
 return <div className="notebook-workspace"><aside className="notebook-library"><span className="eyebrow">Notebook library</span><label className="search"><Icon name="search" size={16}/><input aria-label="Search notes" placeholder="Search notes…" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="note-filter">Category<select aria-label="Note category" value={category} onChange={e=>setCategory(e.target.value)}>{['All notes',...new Set(notes.map(n=>n.category))].map(c=><option key={c}>{c}</option>)}</select></label><div className="note-list">{matches.map(n=><button key={n.id} aria-pressed={note?.id===n.id} className={note?.id===n.id?'selected':''} onClick={()=>setSelected(n.id)}><strong>{n.title}</strong><small>{n.category}</small></button>)}</div></aside><div className="notebook-reading">{note&&Document?<article className="notebook"><span className="eyebrow">{note.category}</span><Document components={{a:NoteLink}}/><footer className="app-footer">Engineering reference</footer></article>:<p className="empty">No matching notes.</p>}</div></div>
}
