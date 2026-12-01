import {sanitizeActivity,sanitizeFeed,unavailableFeed} from '../src/core/activity.mjs';
// New evidence endpoints are fetched anonymously: never publish token-only workflow/deployment metadata.
// All caller repos must already pass the public repository visibility check.
export async function collectActivity(repo,info,previous,fetchPublic){
 const observed=()=>new Date().toISOString(),prior=sanitizeActivity(repo,previous);
 const row=(id,date,extra={})=>({id,date,...extra});
 const array=value=>{if(!Array.isArray(value))throw Error('Invalid public collection');return value};
 const id=value=>Number.isSafeInteger(value)&&value>0?String(value):'';
 async function feed(kind,load){
  try{
   const events=await load();
   return sanitizeFeed(repo,kind,{status:'ok',fetchedAt:observed(),events});
  }catch(error){
   // Do not reuse cached evidence after permission/visibility denial. Rate limits explicitly degrade.
   const message=String(error?.message??error);
   if(/HTTP (401|403|404|451)/.test(message))return unavailableFeed();
   const cached=prior[kind];
   return cached.status==='unavailable'?cached:{...cached,status:'stale'};
  }
 }
 const base='/repos/'+repo;
 const [creation,commit,release,ci,deployment]=await Promise.all([
  feed('creation',async()=>[row('repository',info.created_at)]),
  feed('commit',async()=>array(await fetchPublic(base+'/commits?per_page=10')).map(c=>row(c.sha,c.commit?.committer?.date,{label:c.commit?.message?.slice(0,4000)}))),
  feed('release',async()=>array(await fetchPublic(base+'/releases?per_page=10')).filter(r=>r.draft===false).map(r=>row(r.tag_name,r.published_at,{label:r.tag_name,prerelease:r.prerelease}))),
  feed('ci',async()=>array((await fetchPublic(base+'/actions/runs?per_page=5&branch='+encodeURIComponent(info.default_branch))).workflow_runs).map(run=>row(id(run.id),run.updated_at,{label:run.name?.slice(0,200),sha:run.head_sha,state:run.status,conclusion:run.conclusion}))),
  feed('deployment',async()=>{
   const deployments=array(await fetchPublic(base+'/deployments?per_page=3'));
   const events=await Promise.all(deployments.map(async d=>{
    const deploymentId=id(d.id);if(!deploymentId)throw Error('Invalid deployment id');
    const statuses=array(await fetchPublic(base+'/deployments/'+deploymentId+'/statuses?per_page=1'));
    const s=statuses[0];
    // Deployment object alone is not a deployment outcome; no status means no outcome event.
    return s?[row(deploymentId+'/'+id(s.id),s.created_at,{sha:d.sha,state:s.state})]:[];
   }));
   return events.flat();
  })
 ]);
 return {creation,commit,release,ci,deployment};
}
