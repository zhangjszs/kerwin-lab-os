import {useLanguage} from '../core/i18n';
import React from 'react';
import type {AppDefinition,ProjectDefinition} from '../core/contracts';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';
import {appById} from '../registry/apps';
import {getProjectActions,showcaseLabels,PUBLIC_OS_ORIGIN} from '../core/showcase';
import {resolveReviewedEmbed} from '../core/embed-policy';
import {embedApprovals} from '../registry/embed-approvals';
import {RepositorySummary,useRepositorySnapshot} from './RepositoryActivity';
import {ProjectLinks} from './ProjectLinks';
import {ProjectEvidence,ProjectArchitecture,hasBundledMedia} from './ProjectEvidence';
export function projectStatus(project:ProjectDefinition){return getProjectActions(project)[0].kind==='source'?'Public source':'Online resource'}
export function ProjectPreview({project,app,onRetry,onInline,notice}:{project:ProjectDefinition;app?:AppDefinition;onRetry?:()=>void;onInline?:()=>void;notice?:'isolated'|'unconfirmed'}){
 const {t}=useLanguage();
 const {snapshot,error}=useRepositorySnapshot();
 const approved=!!resolveReviewedEmbed(project,location.origin,embedApprovals);
 const sameOrigin=!!project.demoUrl&&[location.origin,PUBLIC_OS_ORIGIN].includes(new URL(project.demoUrl).origin);
 const icon=app?.icon??(project.appId?appById(project.appId)?.icon:undefined)??(project.category==='Simulation'||project.category==='Robotics'?'flask':'globe');
 return <article className="project-preview" data-showcase-type={project.showcaseType}>
  <div className="preview-hero showcase-hero"><div className="preview-intro">
    <div className="preview-identity"><span className="project-icon"><AppIcon name={icon}/></span><div><span className="eyebrow">{t(showcaseLabels[project.showcaseType])} · {t(project.role??'Project')}</span><span className="project-status">{t(project.category)} · {t(projectStatus(project))}</span></div></div>
    <h1>{t(project.name)}</h1><p className="preview-subtitle">{t(project.subtitle)}</p><p>{t(project.description)}</p>
    <div className="tags" aria-label={t("Technology stack")}>{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
    {!!project.highlights?.length&&<section className="preview-highlights"><h2>{t(project.showcaseType==='engineering-case'?'Engineering highlights':'Highlights')}</h2><ul className="project-highlights">{project.highlights.map(item=><li key={item}><Icon name="check" size={16}/><span>{t(item)}</span></li>)}</ul></section>}
   </div><div className="showcase-evidence"><ProjectEvidence key={project.id} project={project}/></div></div>
  <div className="preview-actions"><ProjectLinks project={project}/>{approved&&onInline&&<button className="quiet" onClick={onInline}>{t('Open inline')}</button>}{notice&&<p className="preview-notice">{t(notice==='isolated'?'Explore the full project in a new tab.':'Continue exploring the project on its own website.')}{onRetry&&<> <button className="text-button" onClick={onRetry}>{t("Try inline again")}</button></>}</p>}</div>
  {!!project.dataDimensions?.length&&<section className="preview-section"><h2>{t("Data dimensions")}</h2><div className="tags">{project.dataDimensions.map(item=><span key={item}>{t(item)}</span>)}</div><p className="muted tiny">{t("Documented analysis capabilities, not live data or measured results.")}</p></section>}
  {hasBundledMedia(project)&&!!project.architecture?.length&&<section className="preview-section"><ProjectArchitecture project={project}/></section>}
  <section className="preview-section"><h2>{t("Repository activity")}</h2><RepositorySummary repo={project.repo} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/><a className="reference-link" href={'https://github.com/'+project.repo+'#readme'} target="_blank" rel="noopener noreferrer">{t("Read the upstream README")} <Icon name="external" size={13}/></a></section>
  {project.reference&&<section className="preview-section"><a className="reference-link" href={project.reference} target="_blank" rel="noopener noreferrer">{t("Project documentation & evidence")} <Icon name="external" size={13}/></a></section>}
  {(notice||project.showcaseType==='live-web')&&<details className="preview-technical"><summary>{t("Technical details")}</summary><p>{t(notice==='unconfirmed'?'An optional inline application requires a validated readiness message before connection.':'Inline viewing is optional and requires an explicitly registered independent origin. The public link is the default.')} {t('No sandbox privileges are relaxed.')}</p><p className="muted" data-embed-policy={approved?'approved':'standalone'}>{t(approved?'Reviewed inline option; connection is not yet verified.':sameOrigin?'Standalone only: shared origin is not eligible for embedding.':'Standalone only: no reviewed inline origin is registered.')}</p></details>}
 </article>
}
