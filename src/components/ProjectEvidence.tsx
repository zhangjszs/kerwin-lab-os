import React from 'react';
import type {ProjectDefinition} from '../core/contracts';
const assets=import.meta.glob('../assets/projects/*.{png,jpg,jpeg,webp}',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export function ProjectArchitecture({project}:{project:ProjectDefinition}){
 const title=project.showcaseType==='engineering-case'?'System modules':project.showcaseType==='data-report'?'Analysis workflow':'Architecture';
 return <section className="project-architecture" aria-label={title}><h2>{title}</h2><p className="muted tiny">Simplified overview based on public project documentation.</p>{project.architecture?.length?<ol className="architecture-flow">{project.architecture.map((step,i)=><li key={step.label}><span className="architecture-index">{i+1}</span><strong>{step.label}</strong><small>{step.detail}</small></li>)}</ol>:<p>{project.description}</p>}</section>;
}
export function ProjectEvidence({project}:{project:ProjectDefinition}){
 const media=project.media,src=media&&assets['../assets/projects/'+media.file];
 const [failed,setFailed]=React.useState(false);
 if(!media||!src||failed)return <ProjectArchitecture project={project}/>;
 return <figure className="preview-cover"><img src={src} width={media.width} height={media.height} alt={media.alt} onError={()=>setFailed(true)}/><figcaption>{media.kind==='diagram'?'Project diagram':media.captureText?'Public website screenshot · captured during release build':'Project screenshot'} · <a href={media.source} target="_blank" rel="noopener noreferrer">Source</a></figcaption></figure>;
}
export function hasBundledMedia(project:ProjectDefinition){return !!project.media&&!!assets['../assets/projects/'+project.media.file]}
