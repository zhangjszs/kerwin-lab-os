import {useLanguage} from '../core/i18n';
import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext} from '../core/contracts';
import {projects} from '../registry/apps';
import {profile} from '../registry/profile';
import {Icon} from '../design-system/Icon';
import {RepositorySummary,useRepositorySnapshot} from '../components/RepositoryActivity';
import './workbench-starter.css';

export default function Workbench({openApp,openContent}:AppContext){
 const {t}=useLanguage();
 const [needsSnapshot,requestSnapshot]=React.useReducer(()=>true,false);
 const {snapshot,error}=useRepositorySnapshot(needsSnapshot);
 const entries=projects.filter(p=>p.repo);
 return <div className="workbench">
  <section className="hero workbench-starter"><div className="hero-copy">
   <span className="eyebrow">{t('Engineering workspace')}</span>
   <h1>{t("Hi, I'm Kerwin.")}</h1>
   <p>{t('I work on autonomous systems and build interactive tools to explain how they work.')}</p>
   <div className="hero-actions">
    <button className="primary" onClick={()=>openApp('perception')}>{t('Try the driving demo')} <Icon name="arrow" size={17}/></button>
    <button className="quiet" onClick={()=>openApp('explorer')}>{t('Browse projects')}</button>
   </div>
  </div><div className="profile-mark" aria-hidden="true"><span>K</span></div></section>
  <section className="work-section workbench-paths" aria-labelledby="workbench-paths-title">
   <div className="section-title"><h2 id="workbench-paths-title">{t('More to explore')}</h2></div>
   <div className="workbench-quick-links">
    <button className="quiet" onClick={()=>openContent('playground','astar')}>{t('Try an A* experiment')} <Icon name="arrow" size={15}/></button>
    <button className="quiet" onClick={()=>openApp('physvis')}>PhysVis <Icon name="arrow" size={15}/></button>
    <button className="quiet" onClick={()=>openApp('engineeringlab')}>{t('Open Engineering Lab')} <Icon name="arrow" size={15}/></button>
    <button className="quiet" onClick={()=>openApp('huatlab')}>{t('HUAT Labwork')} · {t('Win7 course archive')} <Icon name="arrow" size={15}/></button>
   </div>
  </section>
  <details className="work-section workbench-activity" onToggle={event=>{if(event.currentTarget.open)requestSnapshot()}}>
   <summary id="workbench-activity-title">{t('Recent activity')}</summary>
   <section className="activity" aria-labelledby="workbench-activity-title" aria-busy={needsSnapshot&&!snapshot&&!error}>
    {needsSnapshot&&entries.map(project=><article className="activity-project" key={project.id}><h3>{t(project.name)}</h3><RepositorySummary repo={project.repo!} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/></article>)}
    {snapshot?.generatedAt&&<p className="muted tiny">{t('Snapshot generated {date}.',{date:snapshot.generatedAt.slice(0,10)})}</p>}
   </section>
  </details>
  <footer className="app-footer"><span>Kerwin Lab OS · {APP_VERSION}</span><a href={profile.homepage} target="_blank" rel="noopener noreferrer">{t('Original homepage')} <Icon name="external" size={12}/></a></footer>
 </div>
}
