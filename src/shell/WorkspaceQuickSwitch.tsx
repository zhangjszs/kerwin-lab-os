import {useLanguage} from '../core/i18n';
import type {WorkspaceId} from '../core/contracts';
import {WORKSPACES} from '../core/windows';
import type {WorkspaceNames} from '../core/workspace-names';

export function WorkspaceQuickSwitch({active,names,onSwitch}:{active:WorkspaceId;names:WorkspaceNames;onSwitch:(id:WorkspaceId)=>void}){
 const {t}=useLanguage();
 return <div className="quick-workspaces" role="group" aria-label={t('Workspaces')}>
  <strong aria-hidden="true">{t('Workspaces')}</strong>
  <div className="quick-workspace-buttons">{WORKSPACES.map(id=>{
   const label=t('Workspace {number}',{number:id+1});
   return <button key={id} className="quiet" aria-label={names[id]?label+' · '+names[id]:label} aria-pressed={id===active} onClick={()=>onSwitch(id)}>
    <span aria-hidden="true">{id+1}</span>{names[id]&&<bdi aria-hidden="true">{names[id]}</bdi>}
   </button>;
  })}</div>
 </div>;
}
