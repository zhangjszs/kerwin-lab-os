import {observationIsStale,sanitizeActivity} from './activity.mjs';
import type {Snapshot,SnapshotEntry} from './contracts';
export function effectiveSummary(entry:SnapshotEntry|undefined,now=Date.now()):SnapshotEntry|undefined{
 return entry?.status==='ok'&&observationIsStale(entry.fetchedAt,now)?{...entry,status:'stale'}:entry;
}
function record(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==='object'&&!Array.isArray(x)}
function date(x:unknown):x is string{return typeof x==='string'&&Number.isFinite(Date.parse(x))}
export function parseSnapshot(value:unknown,allowed:ReadonlySet<string>):Snapshot{
 if(!record(value)||!Array.isArray(value.entries))throw Error('Invalid snapshot');
 const entries:SnapshotEntry[]=[],seen=new Set<string>();
 for(const row of value.entries){
  if(!record(row)||typeof row.repo!=='string'||!allowed.has(row.repo)||seen.has(row.repo)||(row.status!=='ok'&&row.status!=='stale'&&row.status!=='unavailable'))continue;
  seen.add(row.repo);
  const entry:SnapshotEntry={repo:row.repo,status:row.status};
  if(entry.status==='unavailable'){entries.push(entry);continue}
  if(date(row.fetchedAt))entry.fetchedAt=row.fetchedAt;
  if(typeof row.stars==='number'&&Number.isSafeInteger(row.stars)&&row.stars>=0)entry.stars=row.stars;
  if(row.release===null||typeof row.release==='string'&&row.release.length<=200)entry.release=row.release;
  const c=row.commit;
  if(record(c)&&typeof c.sha==='string'&&/^[a-f0-9]{40}$/i.test(c.sha)&&typeof c.message==='string'&&date(c.date)&&c.url==='https://github.com/'+row.repo+'/commit/'+c.sha)entry.commit={sha:c.sha,message:c.message.slice(0,4000),date:c.date,url:c.url};
  else if(c===null)entry.commit=null;
  if(row.activity)entry.activity=sanitizeActivity(row.repo,row.activity);
  entries.push(entry);
 }
 return {generatedAt:date(value.generatedAt)?value.generatedAt:null,entries};
}
