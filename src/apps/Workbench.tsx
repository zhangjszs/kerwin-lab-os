import {useLanguage} from '../core/i18n';
import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext} from '../core/contracts';
import {projects} from '../registry/apps';
import {profile,contactLinks} from '../registry/profile';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';
import {RepositorySummary,useRepositorySnapshot} from '../components/RepositoryActivity';
import './workbench-starter.css';
export default function Workbench({openApp,openContent}:AppContext){
 const {t}=useLanguage();
 const activity=React.useRef<HTMLElement>(null);
 const [needsSnapshot,requestSnapshot]=React.useReducer(()=>true,false);
 const {snapshot,error}=useRepositorySnapshot(needsSnapshot);
 React.useEffect(()=>{
  if(needsSnapshot||!activity.current)return;
  if(!('IntersectionObserver' in window)){requestSnapshot();return}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();requestSnapshot()}
  });
  observer.observe(activity.current);
  return()=>observer.disconnect();
 },[needsSnapshot]);
 const entries=projects.filter(p=>p.repo);
 return <div className="workbench">
  <section className="hero workbench-starter"><div className="hero-copy">
   <span className="eyebrow">{t("Welcome to my workspace")}</span>
   <h1>{t("Hi, I'm Kerwin.")}</h1>
   <p>{t(profile.summary)}</p>
   <div className="hero-actions">
    <button className="primary" onClick={()=>openContent('playground','astar')} aria-describedby="workbench-starter-hint">{t('Try an A* experiment')} <Icon name="arrow" size={17}/></button>
    <button className="quiet" onClick={()=>openApp('explorer')}>{t('Browse projects')}</button>
   </div>
   <p className="workbench-starter-hint" id="workbench-starter-hint">{t('Find a route, then compare how two algorithms search the same grid.')}</p>
  </div><div className="profile-mark" aria-hidden="true"><span>K</span></div></section>
  <section className="work-section"><button className="feature" onClick={()=>openApp('engineeringlab')}><span className="feature-icon"><AppIcon name="engineeringlab"/></span><span className="feature-copy"><strong>{t('Open Engineering Lab')}</strong><span>{t('Research and reproducible evidence')}</span></span><Icon name="arrow"/></button></section>
  <section className="work-section"><div className="section-title"><h2>{t("Featured project")}</h2><span className="muted tiny">{t("Scientific computing")}</span></div><button className="feature" onClick={()=>openApp('physvis')}><span className="feature-icon"><AppIcon name="flask"/></span><span className="feature-copy"><strong>PhysVis</strong><span>{t("Scientific graphics & physical simulation")}</span><small>{t("Independent physics engine · Interactive 2D / 3D experiments")}</small></span><Icon name="arrow"/></button></section>
  <section className="work-section"><button className="feature" onClick={()=>openApp('huatlab')}><span className="feature-icon"><AppIcon name="huatlab"/></span><span className="feature-copy"><strong>{t('HUAT Labwork')}</strong><span>{t('Win7 course archive')}</span></span><Icon name="arrow"/></button></section>
  <section className="work-section contact-section"><div className="section-title"><h2>{t("Contact & links")}</h2></div><div className="contact-links">{contactLinks.map(link=><a key={link.href} className="quiet" href={link.href} target={link.href.startsWith('https:')?'_blank':undefined} rel="noopener noreferrer"><Icon name={link.icon} size={17}/> {t(link.label)} <Icon name="external" size={13}/></a>)}</div><p className="muted contact-note">{t("Public contact details from my existing personal homepage.")}</p></section>
  <section className="work-section"><div className="section-title"><h2>{t("Research & engineering")}</h2></div><div className="interest-list">{profile.interests.map(interest=><article className="interest-card" key={interest.title}><h3>{t(interest.title)}</h3><p>{t(interest.description)}</p><div className="tags">{interest.tags.map(tag=><span key={tag}>{tag}</span>)}</div></article>)}</div></section>
  <section className="work-section"><div className="section-title"><h2>{t("Background & experience")}</h2><a className="reference-link" href={profile.about} target="_blank" rel="noopener noreferrer">{t("Full profile")} <Icon name="external" size={13}/></a></div><div className="background-list">{profile.background.map(item=><article key={item.title}><strong>{t(item.title)}</strong><p>{t(item.detail)}</p><a href={profile.about} target="_blank" rel="noopener noreferrer">{t('Source')}</a></article>)}</div></section>
  <section ref={activity} className="work-section activity" tabIndex={0} aria-labelledby="workbench-activity-title" aria-busy={needsSnapshot&&!snapshot&&!error} onFocusCapture={requestSnapshot}><div className="section-title"><h2 id="workbench-activity-title">{t("Recent activity")}</h2><span className="muted tiny">{t("Public GitHub data")}</span></div>{entries.map(project=><article className="activity-project" key={project.id}><h3>{t(project.name)}</h3>{needsSnapshot&&<RepositorySummary repo={project.repo!} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/>}</article>)}{snapshot?.generatedAt&&<p className="muted tiny">{t('Snapshot generated {date}.',{date:snapshot.generatedAt.slice(0,10)})}</p>}</section>
  <footer className="app-footer"><span>Kerwin Lab OS · {APP_VERSION}</span><a href={profile.homepage} target="_blank" rel="noopener noreferrer">{t("Original homepage")} <Icon name="external" size={12}/></a></footer>
 </div>
}
