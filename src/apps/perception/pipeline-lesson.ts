import {analyzeCloud,center,defaultCloudOptions,frame} from './point-cloud-lesson';
import {classifyPose,defaultCArrival,lidarArrival,selectPose,withCArrival} from './pose-sync-lesson';
import {defaultClearanceThreshold,previewClearance,shiftTeachingCone,type XY} from './path-clearance-lesson';
import {guardedHandoff,handoffAt} from './route-handoff-lesson';
import {transportAt,transportOffsets,type TransportFault} from './pipeline-transport';

export const pipelineStages=['scan','filter','clusters','pose','path','handoff','delivery','recovery'] as const;
export const pipelineAnchors=pipelineStages.map((_,i)=>i/pipelineStages.length);
const at=(stage:number,phase:number)=>(stage+phase)/pipelineStages.length;
const events={proofRequested:at(5,0),concurrentChange:at(5,.24),proofReturned:at(5,.5),submitChecked:at(5,.74)} as const;
export const handoffResultAnchor=events.submitChecked;
export const pipelineResultAnchor=(step:number)=>step===6?handoffResultAnchor:pipelineAnchors[step-1]??0;
export type PipelineMode='stable'|'replace'|'revoke'|'restart';
export const defaultPipelineSettings={wait:10,age:10,clearance:defaultClearanceThreshold,phase:10,...defaultCloudOptions,cArrival:defaultCArrival,coneX:0,coneY:0,delay:2};
export type PipelineSettings=typeof defaultPipelineSettings;
export const pipelineLimits={
 wait:[0,20,1],age:[1,24,1],clearance:[.2,1,.01],phase:[0,19,1],heightMin:[0,1.25,.01],heightMax:[0,1.25,.01],
 clusterRadius:[.05,6,.05],cArrival:[0,35,1],coneX:[-2,2,.05],coneY:[-2,2,.05],delay:[0,20,1],
} as const;

export function pipelineSettings(raw:Partial<PipelineSettings>){
 const settings={...defaultPipelineSettings};
 for(const key of Object.keys(settings) as (keyof PipelineSettings)[]){
  const value=raw[key];
  if(value!==undefined&&Number.isFinite(value)){
   const [min,max]=pipelineLimits[key];settings[key]=Math.min(max,Math.max(min,value));
  }
 }
 const ordered=[settings.heightMin,settings.heightMax].sort((a,b)=>a-b);
 return {...settings,heightMin:ordered[0],heightMax:ordered[1]};
}

export const pipelineLabels=['Raw returns','Height filter','Cone clusters','Pose matching','Path clearance','Route handoff','Publish to receive','Restart and retry'] as const;
export const pipelineReasons={
 cloud:'No points after filtering',clusters:'No cone candidates',pose:'No eligible pose',
 clearance:'Below the clearance limit',mismatch:'Blocked: different route version',revoked:'Blocked: eligibility revoked',
} as const;
export const pipelineFault=(mode:PipelineMode,fault?:TransportFault):TransportFault|undefined=>fault&&fault!=='none'?fault:(mode==='restart'?'restart':undefined);
export function pipelineSteps(mode:PipelineMode,fault?:TransportFault){
 return [...new Set([...pipelineAnchors,...Object.values(events),...transportOffsets(pipelineFault(mode,fault)),1])].sort((a,b)=>a-b);
}
export function pipelineSnapshot(raw:Partial<PipelineSettings>=defaultPipelineSettings){
 const settings=pipelineSettings(raw),deadline=lidarArrival+settings.wait;
 const samples=withCArrival(settings.cArrival);
 const pose=selectPose(samples,deadline,settings.age);
 const poseRows=samples.map(sample=>({...sample,state:classifyPose(sample,deadline,settings.age)}));
 const cloud=analyzeCloud(frame,settings);
 const originalCenters:XY[]=cloud.gridCandidates.map(group=>{const [x,y]=center(group);return [x,y];});
 const coneCenters=shiftTeachingCone(originalCenters,[settings.coneX,settings.coneY]);
 const geometry=previewClearance(coneCenters,settings.clearance);
 return {settings,deadline,pose,poseRows,cloud,originalCenters,coneCenters,geometry};
}
const baseline=pipelineSnapshot();

export function pipelineAt(position:number,mode:PipelineMode,raw:Partial<PipelineSettings>=defaultPipelineSettings,fault?:TransportFault,snapshot=raw===defaultPipelineSettings?baseline:pipelineSnapshot(raw)){
 const normalized=Number.isFinite(position)?Math.min(1,Math.max(0,position)):0;
 const index=Math.min(pipelineStages.length-1,Math.floor(normalized*pipelineStages.length));
 const progress=normalized*pipelineStages.length-index;
 const {settings,deadline,pose,poseRows,cloud,geometry}=snapshot;
 const {minima,nearest,passes:pathPass}=geometry;
 const threshold=settings.clearance;
 const scenario=mode==='restart'?'stable':mode;
 const hit=(event:keyof typeof events)=>normalized>=events[event];
 const phase=hit('submitChecked')?4:hit('proofReturned')?3:hit('concurrentChange')?2:hit('proofRequested')?1:0;
 const existing=handoffAt(scenario,phase);
 const proof=existing.proof&&pose&&cloud.gridCandidates.length?{...existing.proof,passed:pathPass[1]}:null;
 const guarded=phase===4?guardedHandoff(existing.route,proof,existing.eligible):'pending';
 const handoff={route:existing.route,eligible:existing.eligible,proof,guarded};
 const reason:keyof typeof pipelineReasons|null=!cloud.kept.length?'cloud':!cloud.gridCandidates.length?'clusters':!pose?'pose':!pathPass[1]?'clearance':guarded==='mismatch'||guarded==='revoked'?guarded:null;
 const canPublish=guarded==='pass'&&reason===null;
 const transport=transportAt(normalized,{canPublish,phase:settings.phase,delay:settings.delay,fault:pipelineFault(mode,fault)});
 const {timing,attempts,ackWasLost,acknowledged,restarted,retried,duplicate}=transport;
 const published=attempts>0,accepted=transport.consumed,ackLost=ackWasLost&&!acknowledged;
 const handoffLog=[
  'Validation starts on V17',mode==='replace'?'Active route replaced':mode==='revoke'?'Commit eligibility revoked':'Keep the same route',
  'Validation result returned',reason?pipelineReasons[reason]:'Allowed in this simulation',
 ];
 const event=index===5?(reason&&!['mismatch','revoked'].includes(reason)?pipelineReasons[reason]:handoffLog[phase-1]):
  index===6?(canPublish?transport.latest?.label??'Scheduler clock':'Not published'):
  index===7?(canPublish?transport.latest?.label??'Received once':'No frame reached the receiver.'):null;
 return {frameId:'F001',index,progress,stage:pipelineStages[index],pose,poseRows,deadline,settings,timing,minima,nearest,threshold,pathPass,handoff,handoffLog,transport,
  phase,reason,event,published,accepted,ackWasLost,ackLost,restarted,retried,duplicate,acknowledged,canPublish,rawCount:frame.length,keptCount:cloud.kept.length,clusterCount:cloud.gridCandidates.length};
}
