import {candidates,frame,kept} from './point-cloud-lesson';
import {lidarArrival,poseSamples,selectPose} from './pose-sync-lesson';
import {checks} from './path-clearance-lesson';
import {handoffAt} from './route-handoff-lesson';
import {timingFor} from './latency-lesson';

export const pipelineStages=['scan','filter','clusters','pose','path','handoff','delivery','recovery'] as const;
export const pipelineAnchors=pipelineStages.map((_,i)=>i/pipelineStages.length);
export type PipelineMode='stable'|'replace'|'revoke'|'restart';
const frameId='F001';
const threshold=.55;
const minima=checks.map(path=>Math.min(...path.map(check=>check.distance)));
const pose=selectPose(poseSamples,lidarArrival+10,10);
// Independent scheduler example: 10 ms is the phase within its fixed cycle, not the LiDAR clock.
const timing=timingFor(10,7);

export function pipelineAt(position:number,mode:PipelineMode){
 const normalized=Number.isFinite(position)?Math.min(1,Math.max(0,position)):0;
 const index=Math.min(pipelineStages.length-1,Math.floor(normalized*pipelineStages.length+1e-8));
 const progress=Math.max(0,normalized*pipelineStages.length-index);
 const handoff=handoffAt(mode==='restart'?'stable':mode,4);
 const routePass=minima[1]>=threshold;
 const canPublish=Boolean(pose)&&routePass&&handoff.guarded==='pass';
 // This toy receiver has already recorded the accepted frame ID when an acknowledgement is lost.
 // Retrying the same ID never increments the accepted count in this fixture.
 const accepted=(index===7||(index===6&&progress>=.8))&&canPublish?1:0;
 const duplicate=index===7&&mode==='restart'&&accepted===1;
 return {frameId,index,progress,stage:pipelineStages[index],pose,timing,minima,threshold,handoff,
  accepted,duplicate,canPublish, rawCount:frame.length,keptCount:kept.length,clusterCount:candidates.length};
}
