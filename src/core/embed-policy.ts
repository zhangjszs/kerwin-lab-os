import type {ProjectDefinition} from './contracts';
import {isPublicHTTPS,PUBLIC_OS_ORIGIN,resolveProjectEmbed} from './showcase';
export type EmbedApproval={projectId:string;embedUrl:string;reviewUrl:string};
type EmbedProject=Pick<ProjectDefinition,'id'|'showcaseType'|'embedUrl'>;
function validReview(url:string){
 if(!isPublicHTTPS(url))return false;
 const u=new URL(url);
 return u.origin==='https://github.com'&&/^\/[\w.-]+\/[\w.-]+\/pull\/[1-9][0-9]*$/.test(u.pathname)&&!u.search&&!u.hash;
}
export function resolveReviewedEmbed(project:EmbedProject|undefined,hostOrigin:string,approvals:readonly EmbedApproval[]):URL|null{
 if(!project)return null;
 const matching=approvals.filter(a=>a.projectId===project.id);
 if(matching.length!==1||matching[0].embedUrl!==project.embedUrl||!validReview(matching[0].reviewUrl))return null;
 return resolveProjectEmbed(project,hostOrigin);
}
export function validateEmbedApprovals(projects:readonly EmbedProject[],approvals:readonly EmbedApproval[]):void{
 const ids=new Set<string>();
 for(const a of approvals){
  const project=projects.find(p=>p.id===a.projectId);
  if(ids.has(a.projectId)||!resolveReviewedEmbed(project,PUBLIC_OS_ORIGIN,approvals))throw Error('Invalid reviewed embed approval: '+a.projectId);
  ids.add(a.projectId);
 }
 for(const project of projects)if(project.embedUrl&&!ids.has(project.id))throw Error('Unreviewed embed URL: '+project.id);
}
export function approvedFrameOrigins(approvals:readonly EmbedApproval[]):string[]{
 return [...new Set(approvals.map(a=>new URL(a.embedUrl).origin))].sort();
}
