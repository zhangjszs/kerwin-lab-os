import React from 'react';
import type {AppContext} from '../core/contracts';
import {activityKinds,type ActivityKind,type ActivityEvent,type ActivityFeed} from '../core/activity.mjs';
import {projectActivity,engineeringEvents} from '../core/engineering';
import {projects} from '../registry/apps';
import {useLanguage} from '../core/i18n';
import {useRepositorySnapshot} from './RepositoryActivity';
import './engineering-activity.css';
const labels:Record<ActivityKind,string>={creation:'Repository creation',commit:'Recent commits',release:'Published releases',ci:'CI workflow runs',deployment:'GitHub deployment status'};
const stateLabels:Record<string,string>={queued:'Queued',in_progress:'In progress',completed:'Completed',requested:'Requested',waiting:'Waiting',pending:'Pending',success:'Success',failure:'Failure',neutral:'Neutral',cancelled:'Cancelled',skipped:'Skipped',timed_out:'Timed out',action_required:'Action required',stale:'Stale',startup_failure:'Startup failure',error:'Error',inactive:'Inactive'};
type Translate=(s:string,vars?:Record<string,string|number>)=>string;
function eventLabel(event:ActivityEvent,t:Translate){
 switch(event.kind){
  case 'creation':return t('Repository creation');
  case 'commit':return event.label.split('\n')[0];
  case 'release':return event.label+(event.prerelease?' · '+t('Prerelease'):'');
  case 'ci':return event.label+' · '+t(stateLabels[event.conclusion??event.state]??'Unavailable');
  case 'deployment':return t('GitHub deployment status')+' · '+t(stateLabels[event.state]??'Unavailable');
 }
}
function EventLink({event,t}:{event:ActivityEvent;t:Translate}){
 return <div className="engineering-event"><a href={event.url} target="_blank" rel="noopener noreferrer">{eventLabel(event,t)}</a><small className="muted"><time dateTime={event.date}>{event.date.slice(0,10)}</time>{'sha' in event?' · '+event.sha.slice(0,7):''}</small></div>
}
function FeedStatus({feed,t}:{feed:ActivityFeed;t:Translate}){
 return <p className="muted tiny" data-feed-status={feed.status}>{t(feed.status==='unavailable'?'Data unavailable':feed.status==='stale'?'Cached snapshot':'Public GitHub snapshot')}{feed.status!=='unavailable'?' · '+feed.fetchedAt.slice(0,16).replace('T',' ')+' UTC':''}{feed.status!=='unavailable'&&feed.partial?' · '+t('Partial results'):''}</p>
}
export function EngineeringActivity({context,view}:{context:AppContext;view:'mission'|'journey'}){
 const {t}=useLanguage(),{snapshot,error}=useRepositorySnapshot();
 const [project,setProject]=React.useState(''),[kind,setKind]=React.useState<ActivityKind|''>(''),[period,setPeriod]=React.useState('all');
 const items=projectActivity(projects,snapshot),selected=items.filter(item=>!project||item.project.id===project);
 const events=view==='journey'?engineeringEvents(selected,{kind:kind||undefined,since:period==='all'?undefined:Date.now()-Number(period)*86400000}):[];
 const available=view==='journey'&&selected.some(item=>(kind?[kind]:activityKinds).some(k=>item.feeds[k].status!=='unavailable'));
 return <div className="engineering-activity">
  <header className="section-title"><h2>{t(view==='mission'?'Mission Control':'Journey')}</h2><button className="quiet" onClick={()=>context.openApp(view==='mission'?'journey':'mission')}>{t(view==='mission'?'Journey':'Mission Control')}</button></header>
  <p className="muted">{t('GitHub activity is evidence of reported events, not proof of live system health.')}</p>
  <div className="engineering-filters"><label>{t('Project')}<select aria-label={t('Project')} value={project} onChange={e=>setProject(e.target.value)}><option value="">{t('All projects')}</option>{projects.map(p=><option key={p.id} value={p.id}>{t(p.name)}</option>)}</select></label>
   {view==='journey'&&<><label>{t('Event type')}<select aria-label={t('Event type')} value={kind} onChange={e=>setKind(e.target.value as ActivityKind|'')}><option value="">{t('All events')}</option>{activityKinds.map(k=><option key={k} value={k}>{t(labels[k])}</option>)}</select></label><label>{t('Time range')}<select aria-label={t('Time range')} value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">{t('All available history')}</option><option value="30">{t('Last 30 days')}</option><option value="90">{t('Last 90 days')}</option></select></label></>}
  </div>
  {snapshot?.generatedAt&&<p className="muted tiny">{t('Snapshot generated {date}.',{date:snapshot.generatedAt.slice(0,10)})}</p>}
  {!snapshot&&!error?<p role="status">{t('Loading public repository data…')}</p>:error?<p role="status">{t('Public repository data is unavailable.')}</p>:view==='mission'?
   <div className="engineering-cards">{selected.map(({project:p,feeds,summary})=>{
    const latestTag=summary?.status!=='unavailable'&&typeof summary?.release==='string'?summary.release:null;
    return <article className="engineering-card" key={p.id}>
    <header className="section-title"><h3>{t(p.name)}</h3><button className="quiet" onClick={()=>context.openContent('explorer',p.id)}>{t('Open in OS')}</button></header>
    <p className="muted">{t(p.subtitle)}</p>
    <div className="engineering-feed"><h4>{t('Latest release')}</h4>{summary?.status!=='unavailable'&&typeof summary?.release==='string'?<a href={'https://github.com/'+p.repo+'/releases/tag/'+encodeURIComponent(summary.release)} target="_blank" rel="noopener noreferrer">{summary.release}</a>:<p>{t(summary?.status!=='unavailable'&&summary?.release===null?'No published release reported':'Data unavailable')}</p>}<p className="muted tiny">{t(summary?.status==='stale'?'Cached snapshot':summary?.status==='ok'?'Public GitHub snapshot':'Data unavailable')}{summary?.fetchedAt?' · '+summary.fetchedAt.slice(0,10):''}</p></div>
    <div className="engineering-feed-grid">{activityKinds.map(k=>{
     const otherReleases=k==='release'&&latestTag!==null;
     const rows=feeds[k].events.filter(event=>!otherReleases||event.kind!=='release'||event.label!==latestTag);
     return <section className="engineering-feed" key={k} data-feed-kind={k}><h4>{t(otherReleases?'Other published releases':labels[k])}</h4><FeedStatus feed={feeds[k]} t={t}/>{rows.length?rows.slice(0,k==='commit'?3:2).map(event=><EventLink key={event.id} event={event} t={t}/>):feeds[k].status!=='unavailable'?<p className="muted">{t(otherReleases?'No other releases reported':'No events reported')}</p>:null}</section>
    })}</div>
   </article>})}</div>:
   <><p className="muted">{t('Bounded public history; missing feeds are not evidence of inactivity.')}</p><div className="engineering-timeline" aria-label={t('Engineering timeline')}>{events.map(({project:p,event,freshness})=><article key={p.id+'|'+event.kind+'|'+event.id}><div className="engineering-timeline-marker"/><div><div className="engineering-timeline-head"><time dateTime={event.date}>{event.date.slice(0,10)}</time><span>{t(labels[event.kind])}</span>{freshness==='stale'&&<span>{t('Cached snapshot')}</span>}</div><h3>{t(p.name)}</h3><EventLink event={event} t={t}/><button className="quiet" onClick={()=>context.openContent('explorer',p.id)}>{t('Open in OS')}</button></div></article>)}</div>{!events.length&&<p>{t(available?'No events match the filters.':'Data unavailable')}</p>}<details><summary>{t('Source availability')}</summary>{selected.map(item=><section key={item.project.id}><h4>{t(item.project.name)}</h4>{(kind?[kind]:activityKinds).map(k=><div className="engineering-source-row" key={k}><span>{t(labels[k])}</span><FeedStatus feed={item.feeds[k]} t={t}/></div>)}</section>)}</details></>}
 </div>
}
