// Shared build-time and browser-side allowlist. Never propagate arbitrary upstream URL or payload.
export const activityKinds=['creation','commit','release','ci','deployment'];
const shaPattern=/^[a-f0-9]{40}$/i,numberPattern=/^[1-9][0-9]{0,19}$/;
const ciStates=['queued','in_progress','completed','requested','waiting','pending'];
const ciConclusions=['success','failure','neutral','cancelled','skipped','timed_out','action_required','stale','startup_failure'];
const deploymentStates=['error','failure','inactive','in_progress','queued','pending','success'];
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
// All snapshot views display UTC. Keep fractional precision when crossing a date boundary.
export function utcTimestamp(value){
 if(typeof value!=='string'||value.length>40)return null;
 const parts=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!parts)return null;
 const time=Date.parse(value);
 // Date.parse normalizes impossible calendar dates such as February 30.
 if(!Number.isFinite(time)||new Date(parts[1]+'T00:00:00Z').toISOString().slice(0,10)!==parts[1])return null;
 if(parts[4]==='Z')return value;
 const utc=new Date(time).toISOString();
 return utc.length===24?utc.slice(0,19)+(parts[3]??'')+'Z':null;
}
const str=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
const safeRepo=repo=>typeof repo==='string'&&/^[\w.-]+\/[\w.-]+$/.test(repo)&&!repo.split('/').some(p=>p==='.'||p==='..');
// Release links are built from one encoded path parameter in all snapshot views.
export function isReleaseTag(tag){
 if(!str(tag,200)||tag.includes('..')||tag.includes('@{')||tag.endsWith('.')||/[\x00-\x20\x7f~^:?*\[\\]/.test(tag))return false;
 if(tag.split('/').some(part=>!part||part.startsWith('.')||part.endsWith('.lock')))return false;
 try{encodeURIComponent(tag);return true}catch{return false}
}
export function sanitizeEvent(repo,kind,row){
 if(!safeRepo(repo)||!record(row)||!str(row.id,200))return null;
 const date=utcTimestamp(row.date);if(!date)return null;
 const base='https://github.com/'+repo;
 const event={kind,id:row.id,date};
 switch(kind){
  case 'creation':
   if(row.id!=='repository')return null;
   return {...event,url:base};
  case 'commit':
   if(!shaPattern.test(row.id)||!str(row.label,4000))return null;
   return {...event,label:row.label,sha:row.id,url:base+'/commit/'+row.id};
  case 'release': {
   if(!isReleaseTag(row.id)||row.id!==row.label||typeof row.prerelease!=='boolean')return null;
   return {...event,label:row.label,prerelease:row.prerelease,url:base+'/releases/tag/'+encodeURIComponent(row.id)};
  }
  case 'ci':
   if(!numberPattern.test(row.id)||(typeof row.sha!=='string'||!shaPattern.test(row.sha))||!str(row.label,200)||!ciStates.includes(row.state)||!(row.conclusion===null||ciConclusions.includes(row.conclusion)))return null;
   if(row.state!=='completed'&&row.conclusion!==null)return null;
   return {...event,label:row.label,sha:row.sha,state:row.state,conclusion:row.conclusion,url:base+'/actions/runs/'+row.id};
  case 'deployment': {
   const [deployment,status,extra]=row.id.split('/');
   if(extra!==undefined||!numberPattern.test(deployment??'')||!numberPattern.test(status??'')||(typeof row.sha!=='string'||!shaPattern.test(row.sha))||!deploymentStates.includes(row.state))return null;
   return {...event,sha:row.sha,state:row.state,url:base+'/deployments'};
  }
  default:return null;
 }
}
export function unavailableFeed(){return {status:'unavailable',events:[]}}
export function sanitizeFeed(repo,kind,value){
 if(!record(value)||!['ok','stale','unavailable'].includes(value.status))return unavailableFeed();
 const fetchedAt=utcTimestamp(value.fetchedAt);
 if(value.status==='unavailable'||!fetchedAt||!Array.isArray(value.events))return unavailableFeed();
 const seen=new Set(),events=[];
 for(const row of value.events.slice(0,30)){
  const event=sanitizeEvent(repo,kind,row);
  if(!event||seen.has(event.id))continue;
  seen.add(event.id);events.push(event);
 }
 // Invalid upstream rows must not turn an unknown feed into a confirmed empty feed.
 if(value.events.length>0&&!events.length)return unavailableFeed();
 return {status:value.status,fetchedAt,events:events.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)),...(kind==='deployment'&&value.partial===true?{partial:true}:{})};
}
export function sanitizeActivity(repo,activity,forceStale=false){
 const result={};
 for(const kind of activityKinds){
  const feed=sanitizeFeed(repo,kind,activity?.[kind]);
  result[kind]=forceStale&&feed.status==='ok'?{...feed,status:'stale'}:feed;
 }
 return result;
}
export function observationIsStale(fetchedAt,now=Date.now()){
 const timestamp=Date.parse(fetchedAt??'');
 return !Number.isFinite(timestamp)||now-timestamp>48*60*60*1000;
}
export function effectiveFeed(feed,now=Date.now()){
 if(!feed||feed.status==='unavailable')return unavailableFeed();
 return feed.status==='ok'&&observationIsStale(feed.fetchedAt,now)?{...feed,status:'stale'}:feed;
}
