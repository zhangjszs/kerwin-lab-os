import React from 'react';
import type {AppDefinition,ProjectDefinition} from '../core/contracts';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
import {appById} from '../registry/apps';
import {RepositorySummary,useRepositorySnapshot} from './RepositoryActivity';
import physvisCover from '../assets/projects/physvis-overview.png';

export function projectStatus(project:ProjectDefinition){return project.status==='source'?'Public source':'Online demo linked'}
export function ProjectPreview({project,app,onRetry,notice}:{project:ProjectDefinition;app?:AppDefinition;onRetry?:()=>void;notice?:'isolated'|'unconfirmed'}){
 const {snapshot,error}=useRepositorySnapshot();
 const icon=app?.icon??(project.appId?appById(project.appId)?.icon:undefined)??(project.category==='Simulation'?'flask':project.category==='Robotics'?'flask':'globe');
 const cover=project.cover==='physvis-overview'?physvisCover:null;
 const repo=project.repo;
 return <article className="project-preview">
  <div className={'preview-hero '+(cover?'with-cover':'')}>
   <div className="preview-intro">
    <div className="preview-identity"><span className="project-icon"><AppIcon name={icon}/></span><div><span className="eyebrow">{project.category} · {project.role??'Project'}</span><span className="project-status">{projectStatus(project)}</span></div></div>
    <h1>{project.name}</h1><p className="preview-subtitle">{project.subtitle}</p><p>{project.description}</p>
    <div className="tags">{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
    <div className="entry-actions"><a className="primary" href={project.url} target="_blank" rel="noreferrer">{project.status==='source'?'View source repository':'Open online demo'} <Icon name="external" size={15}/></a>{repo&&project.status!=='source'&&<a className="quiet" href={'https://github.com/'+repo} target="_blank" rel="noreferrer">Source code <Icon name="code" size={15}/></a>}</div>
    {notice&&<p className="preview-notice">{notice==='isolated'?'The full interactive demo opens in a new tab to keep this workspace isolated.':'Inline readiness could not be confirmed. The standalone demo remains available.'}{onRetry&&<> <button className="text-button" onClick={onRetry}>Try inline again</button></>}</p>}
   </div>
   {cover&&<figure className="preview-cover"><img src={cover} width={1440} height={900} alt="PhysVis classroom workbench with experiment navigation, interactive visualization and guidance panel"/><figcaption>Project screenshot · <a href="https://github.com/zhangjszs/physical-modelvis/blob/2da5438fd90712a83c3f2c2747a8205de4608afb/docs/screenshots/01-overview.png" target="_blank" rel="noreferrer">source snapshot</a></figcaption></figure>}
  </div>
  {project.highlights?.length&&<section className="preview-section"><h2>Highlights</h2><ul className="project-highlights">{project.highlights.map(item=><li key={item}><Icon name="check" size={16}/><span>{item}</span></li>)}</ul></section>}
  {project.architecture?.length&&<section className="preview-section"><h2>Architecture</h2><p className="muted tiny">Simplified overview based on public project documentation.</p><ol className="architecture-flow">{project.architecture.map((step,i)=><li key={step.label}><span className="architecture-index">{i+1}</span><strong>{step.label}</strong><small>{step.detail}</small></li>)}</ol></section>}
  {repo&&<section className="preview-section"><h2>Repository activity</h2><RepositorySummary repo={repo} entry={snapshot?.entries.find(e=>e.repo===repo)} loading={!snapshot&&!error}/><a className="reference-link" href={'https://github.com/'+repo+'#readme'} target="_blank" rel="noreferrer">Read the upstream README <Icon name="external" size={13}/></a></section>}
  {project.reference&&<section className="preview-section"><a className="reference-link" href={project.reference} target="_blank" rel="noreferrer">Project documentation &amp; evidence <Icon name="external" size={13}/></a></section>}
  {notice&&<details className="preview-technical"><summary>Technical details</summary><p>{notice==='isolated'?'Same-origin iframes are not allowed by the OS sandbox policy. No exception is made for a sibling path.':'An external application must send an origin- and source-validated APP_READY message before the OS treats its bridge as connected.'} No sandbox privileges have been relaxed.</p></details>}
 </article>
}
