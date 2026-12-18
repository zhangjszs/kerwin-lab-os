// A deterministic browser teaching replay: no ROS messages, processes, persistence or actuator I/O.
import {computeMs,deliveryMs,timingFor} from './latency-lesson';

export const transportFaultOptions=[
 ['none','No added fault'],
 ['restart','Retry after lost acknowledgement'],
 ['exit-before-consume','Exit before consumption'],
 ['exit-after-consume','Exit after consumption'],
 ['lost-record','Lose deduplication record'],
 ['old-generation','Late old-generation message'],
 ['rollback-verified','Rollback with independent evidence'],
 ['rollback-unknown','Rollback without independent evidence'],
] as const;
export type TransportFault=typeof transportFaultOptions[number][0];
export const transportDelayLimits=[0,20,1] as const;
export const transportLabels={
 ready:'Ready; waiting for publish tick',queued:'Queued',published:'Published; waiting for receipt',received:'Received once',
 consumed:'Consumed once',acknowledged:'Acknowledgement received',lost:'Acknowledgement lost',senderRestarted:'Sender restarted',
 timeout:'Acknowledgement timed out',retried:'Retried with the same F001 ID',retryArrived:'Retry reached receiver',duplicate:'Duplicate receipt suppressed',exitBefore:'Receiver exited before consuming',
 exitAfter:'Receiver exited after consuming',receiverRestarted:'Receiver restarted',recordLost:'Deduplication record lost',
 consumedAgain:'Consumed again after record loss',generationAdvanced:'Generation advanced',oldRejected:'Rejected: old generation',
 revoked:'Revocation confirmed',rolledBack:'Older state restored',
 rollbackBlocked:'Blocked: independently confirmed revocation',rollbackUnknown:'Unknown: no independent revocation evidence',
} as const;
export type TransportKind=keyof typeof transportLabels;
export type TransportEvent={
 readonly at:number;
 readonly kind:TransportKind;
 readonly label:typeof transportLabels[TransportKind];
};

const at=(step:number,progress:number)=>(step-1+progress)/8;
export const firstTransport={ready:at(7,.18),queued:at(7,.38),publish:at(7,.47),receive:at(7,.8),consume:at(7,.89)} as const;
const recovery={loss:at(8,.16),restart:at(8,.36),timeout:at(8,.46),retry:at(8,.58),delivery:at(8,.78),consume:at(8,.86),ack:at(8,.94)} as const;
const event=(kind:TransportKind,at:number):TransportEvent=>({kind,at,label:transportLabels[kind]});

function eventPlan(fault:TransportFault):TransportEvent[]{
 const {ready,queued,publish,receive,consume}=firstTransport;
 const first=[
  event('ready',ready),event('queued',queued),event('published',publish),event('received',receive),
 ];
 if(fault==='old-generation'){
  return [...first.slice(0,-1),event('generationAdvanced',at(7,.66)),first[3],event('oldRejected',receive)];
 }

 // The receiver keeps the processed ID, independently of ACK state. Its record may
 // survive an exit, or explicitly be lost in the adverse fixture.
 const processed=new Set<string>();
 let performed=0;
 const frameId='F001';
 const handle=(at:number)=>{
  if(processed.has(frameId))return event('duplicate',at);
  processed.add(frameId);
  return event(performed++===0?'consumed':'consumedAgain',at);
 };
 const hadFirstConsumption=fault!=='exit-before-consume';
 const delivered=[...first,hadFirstConsumption?handle(consume):event('exitBefore',consume)];

 if(fault==='rollback-verified'||fault==='rollback-unknown'){
  // Historical actions are still observed. Whether the older restored state can
  // prove the revocation is a separate question; unknown does not count as success.
  return [...delivered,event('acknowledged',recovery.loss),event('revoked',recovery.restart),
   event('rolledBack',recovery.retry),event(fault==='rollback-verified'?'rollbackBlocked':'rollbackUnknown',recovery.delivery)];
 }
 if(fault==='none')return [...delivered,event('acknowledged',recovery.loss)];
 if(hadFirstConsumption){
  delivered.push(fault==='exit-after-consume'?event('exitAfter',recovery.loss):event('lost',recovery.loss));
 }
 delivered.push(event(fault==='restart'?'senderRestarted':'receiverRestarted',recovery.restart));
 if(fault==='lost-record'){
  processed.clear();
  delivered.push(event('recordLost',recovery.restart));
 }
 const whenHandled=processed.has(frameId)?recovery.delivery:recovery.consume;
 return [...delivered,event('timeout',recovery.timeout),event('retried',recovery.retry),event('retryArrived',recovery.delivery),
  handle(whenHandled),event('acknowledged',recovery.ack)];
}

export function transportOffsets(fault:TransportFault='none'){
 return [...new Set(eventPlan(fault).map(e=>e.at))];
}

type TransportInput={canPublish:boolean;phase:number;delay?:number;fault?:TransportFault};
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
const useDefault=(x:number|undefined,fallback:number)=>typeof x==='number'&&Number.isFinite(x)?x:fallback;
export function transportAt(position:number,{canPublish,phase,delay:inputDelay,fault='none'}:TransportInput){
 const progress=clamp(useDefault(position,0),0,1);
 const delay=clamp(useDefault(inputDelay,deliveryMs),transportDelayLimits[0],transportDelayLimits[1]);
 const timing={...timingFor(Math.round(clamp(useDefault(phase,10),0,19)),computeMs[1],delay),delay};
 const events=canPublish?eventPlan(fault).filter(e=>e.at<=progress):[];
 const has=(kind:TransportKind)=>events.some(e=>e.kind===kind);
 const count=(kind:TransportKind)=>events.filter(e=>e.kind===kind).length;
 const latest=events[events.length-1]??null;
 const enqueued=count('queued'),attempts=count('published')+count('retried');
 const receipts=count('received')+count('retryArrived'),consumed=count('consumed')+count('consumedAgain');
 const acknowledged=has('acknowledged'),ackWasLost=has('lost'),retried=has('retried'),duplicate=has('duplicate');
 const restarted=has('senderRestarted')||has('receiverRestarted');
 const reason=(['rollbackUnknown','rollbackBlocked','oldRejected'] as const).find(has);
 const knowledge=reason==='rollbackUnknown'?'unknown':'known';
 const packet=!canPublish?'blocked':retried?(receipts<2?'retry':'received'):
  receipts?'received':attempts?'first':'idle';
 const range=packet==='retry'?[recovery.retry,recovery.delivery]:[firstTransport.publish,firstTransport.receive];
 const packetProgress=packet==='received'?1:packet==='first'||packet==='retry'?
  clamp((progress-range[0])/(range[1]-range[0]),0,1):0;
 return {timing,events,latest,enqueued,attempts,receipts,consumed,acknowledged,ackWasLost,restarted,retried,duplicate,
  packetProgress,packet,knowledge,reason:reason?transportLabels[reason]:null};
}
