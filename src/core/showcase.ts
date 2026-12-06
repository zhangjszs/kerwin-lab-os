import type {ProjectDefinition,ShowcaseType} from './contracts';
import {embedURL} from './bridge';
export const PUBLIC_OS_ORIGIN='https://zhangjszs.github.io';
export type ProjectAction={kind:'demo'|'report'|'source'|'intro';label:string;href:string};
type Links=Pick<ProjectDefinition,'showcaseType'|'repo'|'demoUrl'|'reportUrl'>;
export const showcaseLabels:Record<ShowcaseType,string>={'live-web':'Live website','data-report':'Data & analysis','engineering-case':'Engineering case study'};
export function getProjectActions(project:Links):ProjectAction[]{
 const source:ProjectAction={kind:'source',label:'View GitHub source',href:'https://github.com/'+project.repo};
 if(project.showcaseType==='engineering-case')return [source];
 if(project.demoUrl)return [{kind:'demo',label:'Open online demo',href:project.demoUrl},source];
 if(project.showcaseType==='data-report'&&project.reportUrl)return [{kind:'report',label:'Open data report',href:project.reportUrl},source];
 return [source];
}
export function isPublicHTTPS(value:string):boolean{try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!!url.hostname}catch{return false}}
export function resolveProjectEmbed(project:Pick<ProjectDefinition,'showcaseType'|'embedUrl'>|undefined,hostOrigin:string):URL|null{
 if(project?.showcaseType!=='live-web'||!project.embedUrl||!isPublicHTTPS(project.embedUrl))return null;
 const url=embedURL(project.embedUrl);
 return url.origin===hostOrigin||url.origin===PUBLIC_OS_ORIGIN?null:url;
}
