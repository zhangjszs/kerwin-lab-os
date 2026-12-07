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
import {ProjectEvidence,hasBundledMedia} from './ProjectEvidence';
export function projectStatus(project:ProjectDefinition){return getProjectActions(project)[0].kind==='source'?'Public source':'Online resource'}
export function ProjectPreview({project,app,onRetry,onInline,notice,onDemo}:{project:ProjectDefinition;app?:AppDefinition;onRetry?:()=>void;onInline?:()=>void;onDemo?:()=>void;notice?:'isolated'|'unconfirmed'}){
 const {t}=useLanguage();
 const isRos2=project.id==='ros2';
 const [activityRequested,requestActivity]=React.useReducer(()=>true,false);
 const {snapshot,error}=useRepositorySnapshot(!isRos2||activityRequested);
 const activity=<><RepositorySummary repo={project.repo} entry={snapshot?.entries.find(e=>e.repo===project.repo)} loading={!snapshot&&!error}/><a className="reference-link" href={'https://github.com/'+project.repo+'#readme'} target="_blank" rel="noopener noreferrer">{t("Read the upstream README")} <Icon name="external" size={13}/></a></>;
 const approved=!!resolveReviewedEmbed(project,location.origin,embedApprovals);
 const sameOrigin=!!project.demoUrl&&[location.origin,PUBLIC_OS_ORIGIN].includes(new URL(project.demoUrl).origin);
 const icon=app?.icon??(project.appId?appById(project.appId)?.icon:undefined)??(project.category==='Simulation'||project.category==='Robotics'?'flask':'globe');
 return <article className="project-preview" data-showcase-type={project.showcaseType}>
  <div className="preview-hero showcase-hero"><div className="preview-intro">
    <div className="preview-identity"><span className="project-icon"><AppIcon name={icon}/></span><div><span className="eyebrow">{t(showcaseLabels[project.showcaseType])} · {t(project.role??'Project')}</span><span className="project-status">{t(project.category)} · {t(projectStatus(project))}</span></div></div>
    <h1>{t(project.name)}</h1><p className="preview-subtitle">{t(project.subtitle)}</p><p>{t(project.description)}</p>
    <div className="tags" aria-label={t("Technology stack")}>{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
   </div>{hasBundledMedia(project)&&<div className="showcase-evidence"><ProjectEvidence key={project.id} project={project}/></div>}</div>
  {isRos2&&<dl className="project-verification">
   <div><dt>{t('My contribution')}</dt><dd>{t('I helped maintain the FSAC workspace, integrate its modules and verify their behavior in simulation.')}</dd></div>
   <div><dt>{t('What was verified')}</dt><dd>{t('Offline closed-loop tests and fault injection check the software. They do not validate the real car, its sensors or safety hardware.')}</dd></div>
  </dl>}
  <div className="preview-actions"><ProjectLinks project={project} withIntroduction onDemo={onDemo}/>{approved&&onInline&&<button className="quiet" onClick={onInline}>{t('Open inline')}</button>}{notice&&<p className="preview-notice">{t(notice==='isolated'?'Explore the full project in a new tab.':'Continue exploring the project on its own website.')}{onRetry&&<> <button className="text-button" onClick={onRetry}>{t("Try inline again")}</button></>}</p>}</div>
  {!!project.dataDimensions?.length&&<section className="preview-section"><h2>{t("Data dimensions")}</h2><div className="tags">{project.dataDimensions.map(item=><span key={item}>{t(item)}</span>)}</div><p className="muted tiny">{t("Documented analysis capabilities, not live data or measured results.")}</p></section>}
  {isRos2?<details className="preview-section preview-activity" onToggle={event=>{if(event.currentTarget.open)requestActivity()}}>
   <summary>{t('Repository activity')}</summary>{activityRequested&&activity}
  </details>:<section className="preview-section"><h2>{t('Repository activity')}</h2>{activity}</section>}
  {(notice||project.showcaseType==='live-web')&&<details className="preview-technical"><summary>{t("Technical details")}</summary><p>{t(notice==='unconfirmed'?'An optional inline application requires a validated readiness message before connection.':'Inline viewing is optional and requires an explicitly registered independent origin. The public link is the default.')} {t('No sandbox privileges are relaxed.')}</p><p className="muted" data-embed-policy={approved?'approved':'standalone'}>{t(approved?'Reviewed inline option; connection is not yet verified.':sameOrigin?'Standalone only: shared origin is not eligible for embedding.':'Standalone only: no reviewed inline origin is registered.')}</p></details>}
 </article>
}
