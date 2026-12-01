import type {ProjectDefinition} from './contracts';
import {isPublicHTTPS,PUBLIC_OS_ORIGIN,resolveProjectEmbed} from './showcase';
export type EmbedApproval={projectId:string;embedUrl:string;reviewUrl:string};
type EmbedProject=Pick<ProjectDefinition,'id'|'showcaseType'|'embedUrl'>;
function validReview(url:string){
 if(!isPublicHTTPS(url))return false;
 const u=new URL(url);
 return u.origin==='https://github.com'&&/^\/[\w.-]+\/[\w.-]+\/pull\/[1-9][0-9]*$/.test(u.pathname)&&!u.search&&!u.hash;
}
// SECURITY INVARIANT: allow-scripts + allow-same-origin is safe only for a
// separately trusted origin. A same-origin frame can access its parent and
// remove its sandbox. Approval never overrides this boundary.
// Accept only canonical HTTP(S) host origins (including local development).
export function isIndependentEmbedURL(url:URL,hostOrigin:string):boolean{
 try{
  const host=new URL(hostOrigin);
  return (host.protocol==='https:'||host.protocol==='http:')&&host.origin===hostOrigin&&
   !host.username&&!host.password&&url.protocol==='https:'&&!url.username&&!url.password&&
   url.origin!==host.origin&&url.origin!==PUBLIC_OS_ORIGIN;
 }catch{return false}
}
export function resolveReviewedEmbed(project:EmbedProject|undefined,hostOrigin:string,approvals:readonly EmbedApproval[]):URL|null{
 if(!project)return null;
 const matching=approvals.filter(a=>a.projectId===project.id);
 if(matching.length!==1||matching[0].embedUrl!==project.embedUrl||!validReview(matching[0].reviewUrl))return null;
 const url=resolveProjectEmbed(project,hostOrigin);
 return url&&isIndependentEmbedURL(url,hostOrigin)?url:null;
}
export function validateEmbedApprovals(projects:readonly EmbedProject[],approvals:readonly EmbedApproval[],hostOrigin=PUBLIC_OS_ORIGIN):void{
 const ids=new Set<string>();
 for(const a of approvals){
  const project=projects.find(p=>p.id===a.projectId);
  if(ids.has(a.projectId)||!resolveReviewedEmbed(project,hostOrigin,approvals))throw Error('Invalid reviewed embed approval: '+a.projectId);
  ids.add(a.projectId);
 }
 for(const project of projects)if(project.embedUrl&&!ids.has(project.id))throw Error('Unreviewed embed URL: '+project.id);
}
export function approvedFrameOrigins(approvals:readonly EmbedApproval[]):string[]{
 return [...new Set(approvals.map(a=>new URL(a.embedUrl).origin))].sort();
}
