import {useLanguage,translate} from '../core/i18n';
import React from 'react';
import {apps,projects,appById} from '../registry/apps';
import type {ProjectDefinition} from '../core/contracts';
import {createWorkspaceSearch} from '../core/search';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';

interface Props{onOpen:(id:string)=>void;onProject:(id:string)=>void;onClose:()=>void;onAppMenu:(e:React.MouseEvent,id:string)=>void}
export function Launcher({onOpen,onProject,onClose,onAppMenu}:Props){
 const {t,language}=useLanguage();
  const [query,setQuery]=React.useState('');
  const search=React.useMemo(()=>createWorkspaceSearch(apps,projects,text=>translate(language,text)),[language]);
  const results=search(query);
  const openApp=(id:string)=>{onOpen(id);onClose()};
  const openProject=(project:ProjectDefinition)=>{
    if(project.appId&&appById(project.appId)?.mode==='embed'){openApp(project.appId);return}
    onProject(project.id);onClose();
  };
  return <div className="launcher-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className="launcher-panel" aria-label={t("Application launcher")}>
      <div className="section-title"><h2>{t("Applications")}</h2><button className="icon-button" aria-label={t("Close launcher")} onClick={onClose}><Icon name="close"/></button></div>
      <label className="search"><Icon name="search"/><input autoFocus aria-label={t("Search applications")} placeholder={t("Search apps and projects…")} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(results.apps[0])openApp(results.apps[0].id);else if(results.projects[0])openProject(results.projects[0]);}}}/><kbd>Esc</kbd></label>
      {results.apps.length>0&&<div className="app-grid">{results.apps.map(a=><button key={a.id} onClick={()=>openApp(a.id)} onContextMenu={e=>onAppMenu(e,a.id)}><span className="dock-icon"><AppIcon name={a.icon}/></span><strong>{t(a.name)}</strong><small>{t(a.subtitle)}</small></button>)}</div>}
      {results.projects.length>0&&<div className="launcher-projects"><h3>{t("Projects")}</h3>{results.projects.map(p=><button key={p.id} className="launcher-project" onClick={()=>openProject(p)}><span className="project-icon"><AppIcon name={(p.appId&&appById(p.appId)?.icon)||'globe'}/></span><span><strong>{t(p.name)}</strong><small>{t(p.subtitle)}</small></span><Icon name="arrow" size={16}/></button>)}</div>}
      {!results.apps.length&&!results.projects.length&&<p className="empty">{t("No matching applications or projects.")}</p>}
      {query.trim()&&<p className="launcher-hint">{t("Enter opens the first result · Esc closes search")}</p>}
    </section>
  </div>;
}
