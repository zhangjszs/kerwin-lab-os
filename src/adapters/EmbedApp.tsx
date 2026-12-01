import React from 'react';
import {useLanguage} from '../core/i18n';
import type {AppContext,AppDefinition} from '../core/contracts';
import {resolveReviewedEmbed} from '../core/embed-policy';
import {embedApprovals} from '../registry/embed-approvals';
import {projects} from '../registry/apps';
import {ProjectPreview} from '../components/ProjectPreview';
import {EmbeddedFrame} from './EmbeddedFrame';

type Props=AppContext&{app:AppDefinition};
export default function EmbedApp({app,theme,visible,active}:Props){
 const {t}=useLanguage(),[inline,setInline]=React.useState(false);
 const project=projects.find(p=>p.appId===app.id);
 const url=resolveReviewedEmbed(project,location.origin,embedApprovals);
 if(!project)return <div className="empty"><h2>{t(app.name)}</h2><p>{t(app.subtitle)}</p><a className="primary" href={app.url} target="_blank" rel="noopener noreferrer">{t('Open online demo')}</a></div>;
 const preview=(retry?:()=>void)=><ProjectPreview project={project} app={app} notice={retry?'unconfirmed':'isolated'} onRetry={retry} onInline={!retry&&url?()=>setInline(true):undefined}/>;
 if(!inline||!url)return preview();
 return <EmbeddedFrame url={url} name={app.name} standalone={project.demoUrl??project.url} theme={theme} visible={visible} active={active} onExit={()=>setInline(false)} renderFallback={retry=><>{preview(retry)}<button className="quiet" onClick={()=>setInline(false)}>{t('Return to preview')}</button></>}/>;
}
