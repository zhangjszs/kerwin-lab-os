import {useLanguage} from '../core/i18n';
import React from 'react';
import type {DesktopState,WorkspaceId} from '../core/contracts';
import {WORKSPACES,workspaceOf,currentWorkspace} from '../core/windows';
import {appById} from '../registry/apps';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
export function Overview({desktop,onSwitch,onOpen,onClose,onApplications}:{desktop:DesktopState;onSwitch:(id:WorkspaceId)=>void;onOpen:(id:string)=>void;onClose:()=>void;onApplications:()=>void}){
 const {t,language}=useLanguage();
 return <div className="overview-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
 <section className="overview-panel" aria-label={t("Activities overview")}>
  <div className="section-title"><h2>{t("Activities")}</h2><div className="entry-actions"><button className="quiet small" onClick={onApplications}><Icon name="grid"/> {t("Applications")}</button><button className="icon-button" aria-label={t("Close Activities")} onClick={onClose}><Icon name="close"/></button></div></div>
  <div className="workspace-grid">{WORKSPACES.map(id=>{const windows=desktop.windows.filter(w=>workspaceOf(w)===id);const selected=currentWorkspace(desktop)===id;
    if(!windows.length)return <button key={id} className={'overview-workspace empty-workspace '+(selected?'selected':'')} aria-pressed={selected} onClick={()=>onSwitch(id)}><span className="workspace-select">{language==='en'?'Workspace ':'工作区 '}{id+1}<span>{language==='en'?'0 windows':'0 个窗口'}</span></span><span className="overview-empty">{t("Empty workspace")}</span></button>;
    return <section className={'overview-workspace '+(currentWorkspace(desktop)===id?'selected':'')} key={id}>
    <button className="workspace-select" aria-pressed={currentWorkspace(desktop)===id} onClick={()=>onSwitch(id)}>{language==='en'?'Workspace ':'工作区 '}{id+1}<span>{windows.length} {language==='en'?(windows.length===1?'window':'windows'):'个窗口'}</span></button>
    <div className="overview-window-list">{windows.map(w=>{const app=appById(w.appId)!;return <button className="overview-window" key={w.appId} aria-label={language==='en'?'Activate '+app.name:'激活'+t(app.name)} onClick={()=>onOpen(app.id)}><span className="overview-window-header"><AppIcon name={app.icon}/><strong>{t(app.name)}</strong></span><span className="overview-window-body"><AppIcon name={app.icon}/><small>{t(w.minimized?'Minimized':w.maximized?'Maximized':w.snap?'Tiled '+w.snap:app.subtitle)}</small></span></button>})}</div>
  </section>})}</div>
  <p className="muted tiny">{t("Window summaries · live app content stays in its own window. Ctrl/Cmd + K searches apps and projects.")}</p>
 </section></div>
}
