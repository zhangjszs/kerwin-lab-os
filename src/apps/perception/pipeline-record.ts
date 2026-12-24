import {pipelineAt,pipelineFault,pipelineSnapshot,pipelineStages,type PipelineMode,type PipelineSettings} from './pipeline-lesson';
import type {TransportFault} from './pipeline-transport';

const columns=['format','data_kind','frame_id','scenario','fault','replay_position','stage_index','stage','state','reason',
 'raw_points','retained_points','clusters','pose_id','min_detour_clearance_m','route_version','proof_version','eligible',
 'publish_attempts','receiver_arrivals','effective_consumptions','acknowledged','transport_event','transport_reason','transport_knowledge','settings_json'] as const;
const reasonStage={cloud:1,clusters:2,pose:3,clearance:4,mismatch:5,revoked:5} as const;
type Cell=string|number|boolean|null|undefined;
function cell(value:Cell){
 const text=value==null?'':String(value);
 return /[",\r\n]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
}

// Both the UI and the CSV observe completed stages immediately before the
// next boundary. A retry in recovery must never change the first delivery.
export function observedStage(index:number,active:ReturnType<typeof pipelineAt>,mode:PipelineMode,
 snapshot:ReturnType<typeof pipelineSnapshot>,fault?:TransportFault){
 if(index>active.index)return undefined;
 if(index===active.index)return active;
 return pipelineAt((index+1-1e-8)/pipelineStages.length,mode,snapshot.settings,fault,snapshot);
}

export function pipelineRecordCSV(position:number,mode:PipelineMode,inputs:Partial<PipelineSettings>,fault?:TransportFault){
 const snapshot=pipelineSnapshot(inputs);
 const active=pipelineAt(position,mode,inputs,fault,snapshot);
 const cursor=(active.index+active.progress)/pipelineStages.length;
 const settings=JSON.stringify(snapshot.settings);
 const rows=pipelineStages.map((stage,i):Cell[]=>{
  const base=['f001-v2','synthetic_teaching',active.frameId,mode,pipelineFault(mode,fault)??'none',cursor,i+1,stage];
  const at=observedStage(i,active,mode,snapshot,fault);
  if(!at)return [...base,'pending',...Array(columns.length-base.length-2).fill(''),settings];
  const caused=at.reason!==null&&reasonStage[at.reason]===i;
  const skipped=(i===4&&!at.nearest[1])||(i>=6&&!at.canPublish);
  const transport=i>=6?at.transport:undefined;
  return [...base,skipped?'skipped':caused?'blocked':'observed',caused||skipped?at.reason:'',
   i===0?at.rawCount:'',i===1?at.keptCount:'',i===2?at.clusterCount:'',i===3?at.pose?.id:'',
   i===4?at.nearest[1]?.distance:'',i===5?at.handoff.route:'',i===5?at.handoff.proof?.version:'',i===5?at.handoff.eligible:'',
   transport?.attempts,transport?.receipts,transport?.consumed,transport?.acknowledged,
   transport?.latest?.kind,transport?.reason,transport?.knowledge,settings];
 });
 return [columns,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
