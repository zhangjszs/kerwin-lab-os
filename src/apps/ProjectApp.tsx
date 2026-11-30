import React from 'react';
import type {AppContext,AppDefinition} from '../core/contracts';
import {projects} from '../registry/apps';
import {ProjectPreview} from '../components/ProjectPreview';

// Project windows render only local evidence and reviewed public links.
export default function ProjectApp({app}:AppContext&{app:AppDefinition}){
 const project=projects.find(p=>p.appId===app.id);
 return project?<ProjectPreview project={project} app={app}/>:<p className="empty">Project metadata is unavailable.</p>;
}
