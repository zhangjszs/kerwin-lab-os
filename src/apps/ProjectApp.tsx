import {useLanguage} from '../core/i18n';
import React from 'react';
import type {AppContext,AppDefinition} from '../core/contracts';
import {projects} from '../registry/apps';
import {ProjectPreview} from '../components/ProjectPreview';

// Project windows render only local evidence and reviewed public links.
export default function ProjectApp({app,openApp}:AppContext&{app:AppDefinition}){
 const {t}=useLanguage();
 const project=projects.find(p=>p.appId===app.id);
 return project?<>{app.id==='ros2'&&<div className="workbench"><button type="button" className="quiet" onClick={()=>openApp('perception')}>{t('Driving Perception')} ↗</button></div>}<ProjectPreview project={project} app={app}/></>:<p className="empty">{t('Project metadata is unavailable.')}</p>;
}
