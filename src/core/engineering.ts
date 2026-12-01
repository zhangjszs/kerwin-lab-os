import type {Snapshot,ProjectDefinition} from './contracts';
import {activityKinds,effectiveFeed,type ActivityKind,type ActivityEvent,type ActivityFeed} from './activity.mjs';
export interface ProjectActivity {project:ProjectDefinition;feeds:Record<ActivityKind,ActivityFeed>;summary:Snapshot['entries'][number]|undefined}
export interface EngineeringEvent {project:ProjectDefinition;event:ActivityEvent;freshness:'ok'|'stale'}
export function projectActivity(projects:readonly ProjectDefinition[],snapshot:Snapshot|null,now=Date.now()):ProjectActivity[]{
 return projects.map(project=>{
  const raw=snapshot?.entries.find(e=>e.repo===project.repo);
  const summary:ProjectActivity['summary']=raw?.status==='ok'&&(!raw.fetchedAt||now-Date.parse(raw.fetchedAt)>48*3600000)?{...raw,status:'stale'}:raw;
  const feeds=Object.fromEntries(activityKinds.map(kind=>[kind,effectiveFeed(summary?.status==='unavailable'?undefined:summary?.activity?.[kind],now)])) as ProjectActivity['feeds'];
  return {project,feeds,summary};
 });
}
export function engineeringEvents(items:readonly ProjectActivity[],filter:{project?:string;kind?:ActivityKind;since?:number}={}):EngineeringEvent[]{
 return items.filter(item=>!filter.project||item.project.id===filter.project).flatMap(item=>activityKinds.flatMap(kind=>{
  if(filter.kind&&filter.kind!==kind)return [];
  const feed=item.feeds[kind];if(feed.status==='unavailable')return [];
  return feed.events.filter(event=>filter.since===undefined||Date.parse(event.date)>=filter.since).map(event=>({project:item.project,event,freshness:feed.status as 'ok'|'stale'}));
 })).sort((a,b)=>Date.parse(b.event.date)-Date.parse(a.event.date)||a.project.id.localeCompare(b.project.id)||a.event.id.localeCompare(b.event.id));
}
