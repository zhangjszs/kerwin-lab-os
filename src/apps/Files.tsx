import React from 'react';
import type {AppContext} from '../core/contracts';
import {virtualFiles,contentHref} from '../registry/lab';
import {virtualChildren,virtualParent,virtualText,type VirtualEntry} from '../core/virtual-files';
import {labTitle} from '../core/lab';
import {projects} from '../registry/apps';
import {ProjectEvidence} from '../components/ProjectEvidence';
import {readBundledNote} from '../services/virtualPreview';
import {useLanguage} from '../core/i18n';
import {Icon} from '../design-system/Icon';
import './files.css';
const entryIcon=(e:VirtualEntry)=>e.kind==='directory'?'folder':e.kind==='link'?'external':e.kind==='image'?'layers':'note';
export default function Files({contentSelection,openContent}:AppContext){
 const {t,language}=useLanguage();
 const initial=virtualFiles.get(contentSelection?.id??'/')??virtualFiles.get('/')!;
 const initialDir=initial.kind==='directory'?initial.path:virtualParent(initial.path);
 const [history,setHistory]=React.useState({paths:[initialDir],index:0}),[selected,setSelected]=React.useState(initial.kind==='directory'?null:initial.path),[query,setQuery]=React.useState(''),[view,setView]=React.useState<'grid'|'list'>('grid'),[sort,setSort]=React.useState<'name'|'type'>('name');
 const directory=history.paths[history.index];
 const entry=selected?virtualFiles.get(selected):undefined;
 const [note,setNote]=React.useState<{key:string;text?:string;failed?:boolean}|null>(null);
 const noteId=entry?.noteId,noteKey=noteId?noteId+':'+language:'';
 React.useEffect(()=>{if(!noteId)return;let active=true;readBundledNote(noteId,language).then(text=>{if(active)setNote({key:noteKey,text})}).catch(()=>{if(active)setNote({key:noteKey,failed:true})});return()=>{active=false}},[noteId,language,noteKey]);
 const title=(e:VirtualEntry)=>e.node?labTitle(e.node,t):t(e.title);
 const select=(path:string|null)=>{setSelected(path);if(path&&virtualFiles.get(path)?.kind==='directory')return;openContent('files',path??directory)};
 const navigate=(path:string,selection:string|null=null)=>{if(virtualFiles.get(path)?.kind!=='directory')return;setHistory(h=>h.paths[h.index]===path?h:{paths:[...h.paths.slice(0,h.index+1),path],index:h.index+1});setSelected(selection);setQuery('');openContent('files',selection??path)};
 // A desktop request is consumed once, including our own echoed openContent calls.
 // Local selection/history changes must not replay an already-consumed request.
 const appliedRequest=React.useRef(contentSelection?.request);
 React.useEffect(()=>{
  if(!contentSelection||appliedRequest.current===contentSelection.request)return;
  appliedRequest.current=contentSelection.request;
  const next=virtualFiles.get(contentSelection.id);if(!next)return;
  const dir=next.kind==='directory'?next.path:virtualParent(next.path),sel=next.kind==='directory'?null:next.path;
  if(dir!==directory){
   setHistory(h=>h.paths[h.index]===dir?h:{paths:[...h.paths.slice(0,h.index+1),dir],index:h.index+1});
   setQuery('');
  }
  if(sel!==selected)setSelected(sel);
 },[contentSelection,directory,selected]);
 const shiftHistory=(delta:number)=>{const index=history.index+delta;if(index<0||index>=history.paths.length)return;setHistory({...history,index});setSelected(null);setQuery('');openContent('files',history.paths[index])};
 const open=(e:VirtualEntry)=>{if(e.kind==='directory')navigate(e.path);else if(e.kind==='link'&&e.sources?.[0])window.open(e.sources[0],'_blank','noopener,noreferrer');else if(e.target)openContent(e.target.app,e.target.id);else select(e.path)};
 const rows=virtualChildren(virtualFiles,directory).filter(e=>[e.name,title(e)].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>(sort==='type'?a.kind.localeCompare(b.kind):Number(b.kind==='directory')-Number(a.kind==='directory'))||title(a).localeCompare(title(b),language)||a.path.localeCompare(b.path));
 const trail=['/',...directory.split('/').filter(Boolean).map((_,i,parts)=>'/'+parts.slice(0,i+1).join('/'))];
 const mediaProject=entry?.mediaProjectId?projects.find(p=>p.id===entry.mediaProjectId):undefined;
 return <div className="virtual-files"><aside className="files-sidebar"><span className="eyebrow">{t('Places')}</span>{virtualChildren(virtualFiles,'/').map(e=><button key={e.path} className={'quiet '+(directory===e.path||directory.startsWith(e.path+'/')?'selected':'')} onClick={()=>navigate(e.path)}><Icon name="folder"/>{title(e)}</button>)}</aside><main className="files-main">
 <header className="files-toolbar"><button aria-label={t('Back')} disabled={history.index===0} onClick={()=>shiftHistory(-1)}>←</button><button aria-label={t('Forward')} disabled={history.index===history.paths.length-1} onClick={()=>shiftHistory(1)}>→</button><button aria-label={t('Up')} disabled={directory==='/'} onClick={()=>navigate(virtualParent(directory))}>↑</button><nav className="files-breadcrumbs" aria-label={t('Path')}>{trail.map(path=><button className="quiet" key={path} onClick={()=>navigate(path)}>{title(virtualFiles.get(path)!)}</button>)}</nav></header>
 <div className="files-toolbar"><label className="search"><Icon name="search"/><input aria-label={t('Search files')} placeholder={t('Search files')} value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label={t('Sort files')} value={sort} onChange={e=>setSort(e.target.value as 'name'|'type')}><option value="name">{t('Name')}</option><option value="type">{t('Type')}</option></select><button aria-pressed={view==='grid'} aria-label={t('Grid view')} onClick={()=>setView('grid')}><Icon name="grid"/></button><button aria-pressed={view==='list'} aria-label={t('List view')} onClick={()=>setView('list')}><Icon name="note"/></button></div>
 <div className="files-location"><code>{directory}</code><small className="muted">{t('Read-only virtual resources')}</small><a href={contentHref('files',entry?.path??directory)} target="_blank" rel="noopener noreferrer">{t('Direct link')}</a></div>
 <div className={'files-items '+view}>{rows.map(e=><button key={e.path} className={'file-item '+(selected===e.path?'selected':'')} aria-pressed={selected===e.path} data-virtual-path={e.path} onClick={()=>select(e.path)} onDoubleClick={()=>open(e)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();open(e)}}}><Icon name={entryIcon(e)} size={view==='grid'?36:20}/><span><strong>{title(e)}</strong><small>{e.name}</small></span></button>)}</div>
 {!rows.length&&<p className="muted">{t('No matching files.')}</p>}
 {entry&&<section className="files-preview" aria-label={t('File preview')}><header className="section-title"><h3>{title(entry)}</h3><button className="quiet" onClick={()=>select(null)}>{t('Close')}</button></header><code>{entry.path}</code>{entry.kind==='directory'?<p>{t('Directory')}</p>:entry.noteId?(note?.key===noteKey&&note.failed?<p>{t('Bundled note unavailable.')}</p>:note?.key===noteKey?<pre>{note.text}</pre>:<p role="status">{t('Loading preview…')}</p>):mediaProject?<ProjectEvidence key={mediaProject.id} project={mediaProject}/>:virtualText(entry)!==null?<pre>{virtualText(entry)}</pre>:null}
 <div className="files-preview-actions"><button className="primary" onClick={()=>open(entry)}>{t(entry.kind==='directory'?'Open folder':entry.kind==='link'?'Open source':'Open in OS')}</button>{entry.target&&entry.kind==='link'&&<button className="quiet" onClick={()=>openContent(entry.target!.app,entry.target!.id)}>{t('Open in OS')}</button>}{entry.sources?.map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{t('Source')}</a>)}</div></section>}
 <footer className="muted tiny">{t('This is a virtual public resource tree, not your device filesystem.')}</footer>
 </main></div>
}
