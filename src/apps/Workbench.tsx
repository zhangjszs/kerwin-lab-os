import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext} from '../core/contracts';
import {projects} from '../registry/apps';
import {profile} from '../registry/profile';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';
import {RepositorySummary,useRepositorySnapshot} from '../components/RepositoryActivity';
export default function Workbench({openApp}:AppContext){
 const {snapshot,error}=useRepositorySnapshot();
 const entries=projects.filter(p=>p.repo);
 return <div className="workbench">
  <section className="hero"><div className="hero-copy"><span className="eyebrow">Welcome to my workspace</span><h1>Hi, I'm Kerwin.</h1><p>{profile.summary}</p><div className="hero-actions"><button className="primary" onClick={()=>openApp('explorer')}>Explore projects <Icon name="arrow" size={17}/></button><button className="quiet" onClick={()=>openApp('notebook')}>Read my notes</button></div></div><div className="profile-mark" aria-hidden="true"><span>K</span></div></section>
  <section className="work-section"><div className="section-title"><h2>Featured project</h2><span className="muted tiny">Scientific computing</span></div><button className="feature" onClick={()=>openApp('physvis')}><span className="feature-icon"><AppIcon name="flask"/></span><span className="feature-copy"><strong>PhysVis</strong><span>Scientific graphics &amp; physical simulation</span><small>Independent physics engine · Interactive 2D / 3D experiments</small></span><Icon name="arrow"/></button></section>
  <section className="work-section contact-section"><div className="section-title"><h2>Contact &amp; links</h2></div><div className="contact-links"><a className="quiet" href={profile.github} target="_blank" rel="noopener noreferrer"><Icon name="github" size={17}/> GitHub profile <Icon name="external" size={13}/></a><a className="quiet" href={profile.homepage} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={17}/> Personal homepage <Icon name="external" size={13}/></a><a className="quiet" href={'mailto:'+profile.email} target="_blank" rel="noopener noreferrer">Email</a></div><p className="muted contact-note">Public contact details from my existing personal homepage.</p></section>
  <section className="work-section"><div className="section-title"><h2>Research &amp; engineering</h2></div><div className="interest-list">{profile.interests.map(interest=><article className="interest-card" key={interest.title}><h3>{interest.title}</h3><p>{interest.description}</p><div className="tags">{interest.tags.map(tag=><span key={tag}>{tag}</span>)}</div></article>)}</div></section>
  <section className="work-section"><div className="section-title"><h2>Background &amp; experience</h2><a className="reference-link" href={profile.about} target="_blank" rel="noopener noreferrer">Full profile <Icon name="external" size={13}/></a></div><div className="background-list">{profile.background.map(item=><article key={item.title}><strong>{item.title}</strong><p>{item.detail}</p></article>)}</div></section>
  <section className="work-section activity"><div className="section-title"><h2>Recent activity</h2><span className="muted tiny">Public GitHub data</span></div>{entries.map(project=><article className="activity-project" key={project.id}><h3>{project.name}</h3><RepositorySummary repo={project.repo!} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/></article>)}{snapshot?.generatedAt&&<p className="muted tiny">Snapshot generated {snapshot.generatedAt.slice(0,10)}.</p>}</section>
  <footer className="app-footer"><span>Kerwin Lab OS · {APP_VERSION}</span><a href={profile.homepage} target="_blank" rel="noopener noreferrer">Original homepage <Icon name="external" size={12}/></a></footer>
 </div>
}
