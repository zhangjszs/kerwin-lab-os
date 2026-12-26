import {isReleaseTag,utcTimestamp} from '../src/core/activity.mjs';
import {isAccessDenied} from './github-http.mjs';
import {collectActivity} from './github-activity.mjs';

export async function collectSnapshotEntry(repo,info,previous,fetchApi,fetchPublic,report=()=>{}){
 const unavailable={repo,status:'unavailable'};
 const confirmedPublic=info?.private===false&&info.visibility==='public';
 if(!confirmedPublic)return unavailable;
 const prior=previous?.repo===repo?previous:null;
 const base='/repos/'+repo;
 const results=await Promise.allSettled([
  fetchApi(base+'/commits?per_page=1'),
  fetchApi(base+'/releases/latest',true),
  collectActivity(repo,info,prior?.activity,fetchPublic)
 ]);
 const [commits,release,activity]=results;
 // A transient response can arrive before a permission denial from another endpoint.
 const failures=results.filter(result=>result.status==='rejected');
 if(failures.length){
  const error=(failures.find(result=>isAccessDenied(result.reason))??failures[0]).reason;
  report(error);
  const cached=cachedEntry(repo,prior,confirmedPublic,error);
  if(!cached)return unavailable;
  // Each public feed has already made its own cache decision. Never restore denied events.
  if(activity.status==='fulfilled')cached.activity=activity.value;
  return cached;
 }
 const c=commits.value[0];
 return {repo,status:'ok',fetchedAt:new Date().toISOString(),stars:info.stargazers_count,activity:activity.value,
  release:release.value===null?null:isReleaseTag(release.value?.tag_name)?release.value.tag_name:undefined,
  commit:c?{sha:c.sha,message:c.commit.message,date:c.commit.committer.date,url:c.html_url}:null};
}

// A failed public-visibility check must never publish cached data.
export function cachedEntry(repo,row,confirmedPublic,error=''){
 if(!confirmedPublic||isAccessDenied(error))return null;
 if(!row||row.repo!==repo||!['ok','stale'].includes(row.status))return null;
 const e={repo,status:'stale'};
 const fetchedAt=utcTimestamp(row.fetchedAt);if(fetchedAt)e.fetchedAt=fetchedAt;
 if(Number.isSafeInteger(row.stars)&&row.stars>=0)e.stars=row.stars;
 if(row.release===null||isReleaseTag(row.release))e.release=row.release;
 const c=row.commit,commitDate=utcTimestamp(c?.date);
 if(c&&typeof c.sha==='string'&&/^[a-f0-9]{40}$/i.test(c.sha)&&typeof c.message==='string'&&commitDate&&c.url==='https://github.com/'+repo+'/commit/'+c.sha)e.commit={sha:c.sha,message:c.message.slice(0,4000),date:commitDate,url:c.url};
 else if(c===null)e.commit=null;
 return e;
}
