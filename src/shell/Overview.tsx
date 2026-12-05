import {useLanguage} from '../core/i18n';
import React from 'react';
import type {DesktopState,WorkspaceId} from '../core/contracts';
import {WORKSPACES,workspaceOf,currentWorkspace} from '../core/windows';
import {appById} from '../registry/apps';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
export function Overview({desktop,onSwitch,onOpen,onClose,onApplications}:{desktop:DesktopState;onSwitch:(id:WorkspaceId)=>void;onOpen:(id:string)=>void;onClose:()=>void;onApplications:()=>void}){
 const {t}=useLanguage();
 const panel=React.useRef<HTMLElement>(null);
 const close=React.useRef<HTMLButtonElement>(null);
 React.useLayoutEffect(()=>{close.current?.focus({preventScroll:true})},[]);
 const keepTabInside=(event:React.KeyboardEvent<HTMLElement>)=>{
   if(event.key!=='Tab')return;
   const controls=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])')??[]);
   const first=controls[0],last=controls.at(-1);
   if(!first||!last)return;
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 };
 return <div className="overview-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
 <section ref={panel} id="activities-overview" role="dialog" aria-modal="true" className="overview-panel" aria-label={t("Activities overview")} onKeyDown={keepTabInside}>
  <div className="section-title"><h2>{t("Activities")}</h2><div className="entry-actions"><button className="quiet small" onClick={onApplications}><Icon name="grid"/> {t("Applications")}</button><button ref={close} className="icon-button" aria-label={t("Close Activities")} onClick={onClose}><Icon name="close"/></button></div></div>
  <div className="workspace-grid">{WORKSPACES.map(id=>{const windows=desktop.windows.filter(w=>workspaceOf(w)===id);const selected=currentWorkspace(desktop)===id;
    if(!windows.length)return <button key={id} className={'overview-workspace empty-workspace '+(selected?'selected':'')} aria-pressed={selected} onClick={()=>onSwitch(id)}><span className="workspace-select">{t('Workspace {number}',{number:id+1})}<span>{t('{count} windows',{count:0})}</span></span><span className="overview-empty">{t("Empty workspace")}</span></button>;
    return <section className={'overview-workspace '+(currentWorkspace(desktop)===id?'selected':'')} key={id}>
    <button className="workspace-select" aria-pressed={currentWorkspace(desktop)===id} onClick={()=>onSwitch(id)}>{t('Workspace {number}',{number:id+1})}<span>{t(windows.length===1?'{count} window':'{count} windows',{count:windows.length})}</span></button>
    <div className="overview-window-list">{windows.map(w=>{const app=appById(w.appId)!;return <button className="overview-window" key={w.appId} aria-label={t('Activate {name}',{name:t(app.name)})} onClick={()=>onOpen(app.id)}><span className="overview-window-header"><AppIcon name={app.icon}/><strong>{t(app.name)}</strong></span><span className="overview-window-body"><AppIcon name={app.icon}/><small>{t(w.minimized?'Minimized':w.maximized?'Maximized':w.snap?'Tiled '+w.snap:app.subtitle)}</small></span></button>})}</div>
  </section>})}</div>
  <p className="muted tiny">{t("Window summaries · live app content stays in its own window. Ctrl/Cmd + K searches apps and projects.")}</p>
 </section></div>
}
