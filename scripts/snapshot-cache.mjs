import {sanitizeActivity} from '../src/core/activity.mjs';
import {isAccessDenied} from './github-http.mjs';
// A failed public-visibility check must never publish cached data.
export function cachedEntry(repo,row,confirmedPublic,error=''){
 if(!confirmedPublic||isAccessDenied(error))return null;
 if(!row||row.repo!==repo||!['ok','stale'].includes(row.status))return null;
 const e={repo,status:'stale'};
 if(typeof row.fetchedAt==='string'&&Number.isFinite(Date.parse(row.fetchedAt)))e.fetchedAt=row.fetchedAt;
 if(Number.isSafeInteger(row.stars)&&row.stars>=0)e.stars=row.stars;
 if(row.release===null||typeof row.release==='string'&&row.release.length<=200)e.release=row.release;
 const c=row.commit;
 if(c&&typeof c.sha==='string'&&/^[a-f0-9]{40}$/i.test(c.sha)&&typeof c.message==='string'&&typeof c.date==='string'&&Number.isFinite(Date.parse(c.date))&&c.url==='https://github.com/'+repo+'/commit/'+c.sha)e.commit={sha:c.sha,message:c.message.slice(0,4000),date:c.date,url:c.url};
 else if(c===null)e.commit=null;
 if(row.activity)e.activity=sanitizeActivity(repo,row.activity,true);
 return e;
}
