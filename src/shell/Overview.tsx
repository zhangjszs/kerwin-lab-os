import {useLanguage} from '../core/i18n';
import React from 'react';
import type {DesktopState,WorkspaceId} from '../core/contracts';
import {WORKSPACES,workspaceOf,currentWorkspace} from '../core/windows';
import {appById} from '../registry/apps';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
import {WORKSPACE_NAME_LIMIT,workspaceNamesFrom,type WorkspaceNames} from '../core/workspace-names';
export function Overview({desktop,names,onRename,onMove,onSwitch,onOpen,onClose,onApplications}:{desktop:DesktopState;names:WorkspaceNames;onRename:(names:WorkspaceNames)=>void;onMove:(id:string,workspace:WorkspaceId)=>void;onSwitch:(id:WorkspaceId)=>void;onOpen:(id:string)=>void;onClose:()=>void;onApplications:()=>void}){
 const {t}=useLanguage();
 const panel=React.useRef<HTMLElement>(null);
 const close=React.useRef<HTMLButtonElement>(null);
 const edit=React.useRef<HTMLButtonElement>(null);
 const firstName=React.useRef<HTMLInputElement>(null);
 const moveToggle=React.useRef<HTMLButtonElement>(null);
 const moveWindow=React.useRef<HTMLSelectElement>(null);
 const [move,setMove]=React.useState<{id:string;destination?:WorkspaceId}|null>(null);
 const [status,setStatus]=React.useState('');
 const moving=move!==null;
 const target=desktop.windows.find(w=>w.appId===move?.id);
 const destinations=target?WORKSPACES.filter(id=>id!==workspaceOf(target)):[];
 const destination=move?.destination!==undefined&&destinations.includes(move.destination)?move.destination:undefined;
 const [draft,setDraft]=React.useState<WorkspaceNames|null>(null);
 const editing=draft!==null;
 React.useLayoutEffect(()=>{close.current?.focus({preventScroll:true})},[]);
 React.useLayoutEffect(()=>{if(editing)firstName.current?.focus({preventScroll:true})},[editing]);
 React.useLayoutEffect(()=>{if(moving)moveWindow.current?.focus({preventScroll:true})},[moving]);
 const stopMoving=()=>{setMove(null);moveToggle.current?.focus({preventScroll:true})};
 const stopEditing=()=>{setDraft(null);edit.current?.focus({preventScroll:true})};
 const workspaceLabel=(id:WorkspaceId)=>t('Workspace {number}',{number:id+1});
 const workspaceOption=(id:WorkspaceId)=>names[id]?workspaceLabel(id)+' · '+names[id]:workspaceLabel(id);
 const keepTabInside=(event:React.KeyboardEvent<HTMLElement>)=>{
   if((editing||moving)&&event.key==='Escape'){
     event.stopPropagation();
     if(!event.nativeEvent.isComposing){event.preventDefault();if(editing)stopEditing();else stopMoving()}
     return;
   }
   if(event.key!=='Tab')return;
   const controls=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled])')??[]);
   const first=controls[0],last=controls.at(-1);
   if(!first||!last)return;
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 };
 return <div className="overview-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
 <section ref={panel} id="activities-overview" role="dialog" aria-modal="true" className="overview-panel" aria-label={t("Activities overview")} onKeyDown={keepTabInside}>
  <div className="section-title"><h2>{t("Activities")}</h2><div className="entry-actions"><button className="quiet small" onClick={onApplications}><Icon name="grid"/> {t("Applications")}</button><button ref={close} className="icon-button" aria-label={t("Close Activities")} onClick={onClose}><Icon name="close"/></button></div></div>
  <div className="workspace-tools entry-actions">
    <button ref={edit} className="quiet small" aria-expanded={editing} onClick={()=>{if(editing)stopEditing();else{setMove(null);setStatus('');setDraft({...names})}}}>{t("Workspace names")}</button>
    <button ref={moveToggle} className="quiet small" aria-expanded={moving} disabled={!desktop.windows.length} onClick={()=>{if(moving)stopMoving();else{setDraft(null);setStatus('');setMove({id:desktop.active??desktop.windows[0].appId})}}}>{t("Move a window")}</button>
  </div>
  {draft&&<form className="workspace-name-form" onSubmit={event=>{event.preventDefault();onRename(workspaceNamesFrom(draft));stopEditing()}}>
    <p id="workspace-name-help" className="muted tiny">{t("Leave a name blank to restore the default.")}</p>
    <div className="workspace-name-fields">{WORKSPACES.map(id=><label key={id}><span>{workspaceLabel(id)}</span><input ref={id===0?firstName:undefined} dir="auto" autoComplete="off" aria-describedby="workspace-name-help" value={draft[id]??''} onChange={event=>{const name=Array.from(event.target.value).slice(0,WORKSPACE_NAME_LIMIT).join('');setDraft(current=>({...current,[id]:name}))}}/></label>)}</div>
    <div className="entry-actions"><button type="submit" className="primary small">{t("Save")}</button><button type="button" className="quiet small" onClick={stopEditing}>{t("Cancel")}</button></div>
  </form>}
  {move&&<form className="workspace-name-form" onSubmit={event=>{
    event.preventDefault();if(!target||destination===undefined)return;
    onMove(target.appId,destination);
    setStatus(t('Moved {name} to {workspace}.',{name:t(appById(target.appId)!.name),workspace:workspaceOption(destination)}));
    stopMoving();
  }}>
    <div className="workspace-move-fields workspace-name-fields">
      <label><span>{t("Window")}</span><select ref={moveWindow} value={move.id} onChange={event=>setMove({id:event.target.value})}>
        {desktop.windows.map(w=><option key={w.appId} value={w.appId}>{t(appById(w.appId)!.name)} · {workspaceOption(workspaceOf(w))}</option>)}
      </select></label>
      <label><span>{t("Destination workspace")}</span><select value={destination??''} disabled={!target} onChange={event=>setMove({...move,destination:destinations.find(id=>String(id)===event.target.value)})}>
        <option value="" disabled>{t("Choose a workspace")}</option>
        {destinations.map(id=><option key={id} value={id}>{workspaceOption(id)}</option>)}
      </select></label>
    </div>
    <div className="entry-actions"><button type="submit" className="primary small" disabled={destination===undefined}>{t("Move")}</button><button type="button" className="quiet small" onClick={stopMoving}>{t("Cancel")}</button></div>
  </form>}
  <div role="status" className={status?'workspace-move-status muted tiny':undefined}>{status}</div>
  <div className="workspace-grid">{WORKSPACES.map(id=>{const windows=desktop.windows.filter(w=>workspaceOf(w)===id);const selected=currentWorkspace(desktop)===id;
    if(!windows.length)return <button key={id} className={'overview-workspace empty-workspace '+(selected?'selected':'')} aria-pressed={selected} onClick={()=>onSwitch(id)}><span className="workspace-select"><bdi>{names[id]??workspaceLabel(id)}</bdi><span>{t('{count} windows',{count:0})}</span></span><span className="overview-empty">{t("Empty workspace")}</span></button>;
    return <section className={'overview-workspace '+(currentWorkspace(desktop)===id?'selected':'')} key={id}>
    <button className="workspace-select" aria-pressed={currentWorkspace(desktop)===id} onClick={()=>onSwitch(id)}><bdi>{names[id]??workspaceLabel(id)}</bdi><span>{t(windows.length===1?'{count} window':'{count} windows',{count:windows.length})}</span></button>
    <div className="overview-window-list">{windows.map(w=>{const app=appById(w.appId)!;return <button className="overview-window" key={w.appId} aria-label={t('Activate {name}',{name:t(app.name)})} onClick={()=>onOpen(app.id)}><span className="overview-window-header"><AppIcon name={app.icon}/><strong>{t(app.name)}</strong></span><span className="overview-window-body"><AppIcon name={app.icon}/><small>{t(w.minimized?'Minimized':w.maximized?'Maximized':w.snap?'Tiled '+w.snap:app.subtitle)}</small></span></button>})}</div>
  </section>})}</div>
  <p className="muted tiny">{t("Window summaries · live app content stays in its own window. Ctrl/Cmd + K searches apps and projects.")}</p>
 </section></div>
}
