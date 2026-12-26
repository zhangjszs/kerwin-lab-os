import {useLanguage} from '../core/i18n';
import React from 'react';
import type {Snapshot,SnapshotEntry} from '../core/contracts';
import {getSnapshot} from '../services/snapshot';
import {effectiveSummary} from '../core/snapshot';
import {Icon} from '../design-system/Icon';

export function useRepositorySnapshot(enabled=true){
 const [snapshot,setSnapshot]=React.useState<Snapshot|null>(null);
 const [error,setError]=React.useState(false);
 React.useEffect(()=>{if(!enabled)return;let active=true;getSnapshot().then(s=>{if(active)setSnapshot(s)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[enabled]);
 return {snapshot,error};
}
export function RepositorySummary({repo,entry:raw,loading=false}:{repo:string;entry?:SnapshotEntry;loading?:boolean}){
 const {t}=useLanguage();
 const entry=effectiveSummary(raw);
 if(!entry||entry.status==='unavailable')return <p className="muted tiny">{t(loading?'Loading public repository data…':'Public repository data is unavailable.')}</p>;
 return <div className="repository-summary">
  <div className="repository-metrics">
   {typeof entry.stars==='number'&&<span><strong>{entry.stars}</strong> {t("stars")}</span>}
   {entry.release&&<a href={'https://github.com/'+repo+'/releases/tag/'+encodeURIComponent(entry.release)} target="_blank" rel="noopener noreferrer">{t("Release")} <strong>{entry.release}</strong> <Icon name="external" size={12}/></a>}
   {entry.release===null&&<span>{t("No published release reported")}</span>}
  </div>
  {entry.commit&&<a className="repository-commit" href={entry.commit.url} target="_blank" rel="noopener noreferrer"><Icon name="code" size={16}/><span><strong>{entry.commit.message.split('\n')[0]}</strong><small>{entry.commit.date.slice(0,10)} · {entry.commit.sha.slice(0,7)}</small></span><Icon name="external" size={12}/></a>}
  <small className="muted snapshot-label">{t(entry.status==='stale'?'Cached snapshot':'Public GitHub snapshot')}{entry.fetchedAt?' · '+entry.fetchedAt.slice(0,10):''} · {t('commits are not deployment evidence')}</small>
 </div>
}
