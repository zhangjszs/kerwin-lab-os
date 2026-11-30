import React from 'react';
import type {AppDefinition,ProjectDefinition} from '../core/contracts';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
import {appById} from '../registry/apps';
import {getProjectActions,showcaseLabels} from '../core/showcase';
import {RepositorySummary,useRepositorySnapshot} from './RepositoryActivity';
import {ProjectLinks} from './ProjectLinks';
import {ProjectEvidence,ProjectArchitecture,hasBundledMedia} from './ProjectEvidence';
export function projectStatus(project:ProjectDefinition){return getProjectActions(project)[0].kind==='source'?'Public source':'Online resource'}
export function ProjectPreview({project,app,onRetry,notice}:{project:ProjectDefinition;app?:AppDefinition;onRetry?:()=>void;notice?:'isolated'|'unconfirmed'}){
 const {snapshot,error}=useRepositorySnapshot();
 const icon=app?.icon??(project.appId?appById(project.appId)?.icon:undefined)??(project.category==='Simulation'||project.category==='Robotics'?'flask':'globe');
 return <article className="project-preview" data-showcase-type={project.showcaseType}>
  <div className="preview-hero showcase-hero"><div className="preview-intro">
    <div className="preview-identity"><span className="project-icon"><AppIcon name={icon}/></span><div><span className="eyebrow">{showcaseLabels[project.showcaseType]} · {project.role??'Project'}</span><span className="project-status">{project.category} · {projectStatus(project)}</span></div></div>
    <h1>{project.name}</h1><p className="preview-subtitle">{project.subtitle}</p><p>{project.description}</p>
    <div className="tags" aria-label="Technology stack">{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
    {!!project.highlights?.length&&<section className="preview-highlights"><h2>{project.showcaseType==='engineering-case'?'Engineering highlights':'Highlights'}</h2><ul className="project-highlights">{project.highlights.map(item=><li key={item}><Icon name="check" size={16}/><span>{item}</span></li>)}</ul></section>}
   </div><div className="showcase-evidence"><ProjectEvidence key={project.id} project={project}/></div></div>
  <div className="preview-actions"><ProjectLinks project={project}/>{notice&&<p className="preview-notice">{notice==='isolated'?'Explore the full project in a new tab.':'Continue exploring the project on its own website.'}{onRetry&&<> <button className="text-button" onClick={onRetry}>Try inline again</button></>}</p>}</div>
  {!!project.dataDimensions?.length&&<section className="preview-section"><h2>Data dimensions</h2><div className="tags">{project.dataDimensions.map(item=><span key={item}>{item}</span>)}</div><p className="muted tiny">Documented analysis capabilities, not live data or measured results.</p></section>}
  {hasBundledMedia(project)&&!!project.architecture?.length&&<section className="preview-section"><ProjectArchitecture project={project}/></section>}
  <section className="preview-section"><h2>Repository activity</h2><RepositorySummary repo={project.repo} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/><a className="reference-link" href={'https://github.com/'+project.repo+'#readme'} target="_blank" rel="noopener noreferrer">Read the upstream README <Icon name="external" size={13}/></a></section>
  {project.reference&&<section className="preview-section"><a className="reference-link" href={project.reference} target="_blank" rel="noopener noreferrer">Project documentation &amp; evidence <Icon name="external" size={13}/></a></section>}
  {notice&&<details className="preview-technical"><summary>Technical details</summary><p>{notice==='isolated'?'Inline viewing is optional and requires an explicitly registered independent origin. The public link is the default.':'An optional inline application requires a validated readiness message before connection.'} No sandbox privileges are relaxed.</p></details>}
 </article>
}
