import React,{useId,useMemo,useRef,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {pipelineShareHref,type PipelineLink} from '../../core/perception-link';
import {minCandidatePoints} from './point-cloud-lesson';
import {lidarArrival,lidarStamp} from './pose-sync-lesson';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import {pipelineAnchors,pipelineAt,pipelineFault,pipelineLabels,pipelineLimits,pipelineReasons,pipelineResultAnchor,pipelineSnapshot,pipelineSteps,defaultPipelineSettings,type PipelineMode,type PipelineSettings} from './pipeline-lesson';
import {transportFaultOptions,type TransportFault} from './pipeline-transport';
import {pipelineArticles} from './pipeline-blog';
import {observedStage,pipelineRecordCSV} from './pipeline-record';
import PipelineGeometry from './PipelineGeometry';
import './pipeline-lesson.css';

const modes=[['stable','Keep the same route'],['replace','Replace route mid-check'],['revoke','Revoke eligibility'],['restart','Retry after lost acknowledgement']] as const;
const options=[
 ['wait','Wait budget','ms'],['age','Maximum pose age','ms'],['cArrival','INS C arrival','ms'],
 ['heightMin','Minimum point height','m'],['heightMax','Maximum point height','m'],['clusterRadius','Clustering radius','m'],
 ['clearance','Minimum centreline clearance','m'],['phase','Input arrival within the cycle','ms'],['delay','Communication delay','ms'],
] as const;
const rules={future:'After frame timestamp',late:'Arrived after deadline',stale:'Too old',eligible:'Eligible'} as const;
const clockKeys=[['arrival','Arrival'],['compute','Compute time'],['ready','Ready'],['wait','Waiting for next tick'],['publish','Publish at'],['receive','Receive at'],['elapsed','End-to-end elapsed']] as const;
const fmt=(value:number)=>Number.isFinite(value)?value.toFixed(2):'—';

function PipelineShare({step,scenario}:{step:number;scenario:PipelineMode}){
 const {t}=useLanguage();
 const input=useRef<HTMLInputElement>(null);
 const [copied,setCopied]=useState('');
 const href=pipelineShareHref(window.location.href,step,scenario);
 const copy=async()=>{
  setCopied('');
  try{await navigator.clipboard.writeText(href);setCopied(href)}
  catch{if(input.current?.value===href){input.current.focus();input.current.select()}}
 };
 return <details className="pipeline-extra pipeline-share">
  <summary>{t('Share this replay stage')}</summary>
  <p>{t('Opens this stage paused, with default inputs and no extra injected fault.')}</p>
  <label>{t('Replay link')}<input ref={input} value={href} readOnly onFocus={e=>e.currentTarget.select()}/></label>
  <button type="button" className="quiet" onClick={()=>void copy()}>{t('Copy experiment link')}</button>
  <span role="status">{copied===href?t('Experiment link copied.'):''}</span>
 </details>;
}

export default function PipelineWalkthrough({visible,headingId,link}:{visible:boolean;headingId:string;link?:PipelineLink}){
 const {t}=useLanguage();
 const stageId=useId(),selectId=useId(),controls=useRef<HTMLDivElement>(null);
 const [mode,setMode]=useState<PipelineMode>(link?.scenario??'stable');
 const [settings,setSettings]=useState(defaultPipelineSettings);
 const [fault,setFault]=useState<TransportFault|undefined>();
 const snapshot=useMemo(()=>pipelineSnapshot(settings),[settings]);
 const replay=useLessonReplay(visible,pipelineResultAnchor(link?.step??1),17000);
 const state=pipelineAt(replay.position,mode,settings,fault,snapshot);
 const {index,stage,frameId,progress,pose,minima,threshold,pathPass,handoff,accepted,duplicate,timing,canPublish,reason,event,transport}=state;
 const delivery=observedStage(6,state,mode,snapshot,fault);
 const hasGeometry=state.nearest[1]!==null;
 const visibleAfter={cloud:1,clusters:2,pose:3,clearance:4,mismatch:5,revoked:5} as const;
 const shownReason=reason&&index>=visibleAfter[reason]?pipelineReasons[reason]:null;
 const passedText=(passed:boolean)=>t(passed?'Passes this centreline check':'Below the clearance limit');
 const verdict=handoff.guarded==='pending'?(index>=5&&shownReason?t(shownReason):t('Pending')):handoff.guarded==='pass'?t('Allowed in this simulation'):t(shownReason??'Blocked: no validation');
 const scroll=()=>controls.current?.scrollIntoView({block:'start'});
 const changeSetting=(key:keyof PipelineSettings,value:number)=>{setSettings(old=>({...old,[key]:value}));replay.seek(0)};
 const changeFault=(next:TransportFault)=>{
  // The restart preset injects a lost ACK by default. Leaving it must also
  // clear the preset so the selector, share link and exported scenario agree.
  if(mode==='restart'&&next!=='restart')setMode('stable');
  setFault(next);
  replay.seek(0);
 };
 const jump=(i:number)=>{replay.seek(pipelineAnchors[i]??0);scroll()};
 const exportRecord=()=>{
  const href=URL.createObjectURL(new Blob([pipelineRecordCSV(replay.position,mode,settings,fault)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=href;link.download='f001-synthetic-stage-record.csv';
  document.body.append(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(href),1000);
 };
 const stats=<><span>{t('Transmission attempts')}: {transport.attempts}</span>{' · '}<span>{t('Receiver arrivals')}: {transport.receipts}</span>{' · '}<span>{t('Effective consumption')}: {accepted}</span></>;
 const details=[
  <>{t('Raw returns')}: {state.rawCount} {t('Points')}</>,
  <>{t('After filtering')}: {state.keptCount}/{state.rawCount} {t('Points')} · {t('Rejected returns')}: {state.rawCount-state.keptCount} · {fmt(snapshot.cloud.options.heightMin)}–{fmt(snapshot.cloud.options.heightMax)} m</>,
  <>{t('Cluster candidates')}: {state.clusterCount} · r = {fmt(snapshot.cloud.options.clusterRadius)} m · ≥{minCandidatePoints} {t('Points')}</>,
  <>{pose?`INS ${pose.id} · ${pose.stamp} ms`:t('No eligible pose')}{pose?.id==='B'&&snapshot.poseRows.find(row=>row.id==='C')?.state==='late'?<> · C: {t('Arrived after deadline')}</>:null}</>,
  hasGeometry?<>{minima.map((distance,i)=><span key={i} className={pathPass[i]?'pipeline-pass':'pipeline-reject'}>{i+1}: {fmt(distance)} m {pathPass[i]?'✓':'×'}{' '}</span>)}<small> / ≥ {threshold.toFixed(2)} m</small></>:t('Unavailable'),
  <>{t('Current route')}: {handoff.route} · {t('Validation record')}: {handoff.proof?`${handoff.proof.version} ${handoff.proof.passed?'✓':'×'}`:'—'} · {t('Commit eligibility')}: {handoff.eligible?'✓':'×'}</>,
  <>{canPublish?<>{t('Scheduler clock')}: {timing.ready} → {timing.publish} → {timing.receive} ms · {t('Receiver arrivals')}: {delivery?.transport.receipts}</>:t('Skipped')}</>,
  <>{stats}</>,
 ];
 return <section id="perception-pipeline" className="cloud-lesson pipeline-lesson" aria-labelledby={headingId} data-pipeline-stage={stage} data-pipeline-playing={replay.playing}>
  <header><p className="cloud-eyebrow">ROS 1 / F001 · 01–08</p>
   <h2 id={headingId} tabIndex={-1}>{t('One frame through the full pipeline')}</h2>
   <p>{t('Synthetic teaching replay. No vehicle data, live command or measured latency.')}</p>
  </header>
  <PipelineShare step={index+1} scenario={mode}/>
  <div className="pipeline-console" ref={controls}>
   <LessonTransport allowBack replay={replay} anchors={pipelineSteps(mode,fault)} playLabel="Play full pipeline" onStart={scroll} onStep={scroll}/>
   <div className="pipeline-nav">
    <label htmlFor={selectId}>{t('Handoff scenarios')}</label>
    <select id={selectId} data-pipeline-mode value={mode} onChange={e=>{setMode(e.currentTarget.value as PipelineMode);setFault(undefined);replay.seek(0)}}>
     {modes.map(([key,label])=><option value={key} key={key}>{t(label)}</option>)}
    </select>
    <label htmlFor={stageId}>{t('Replay stage')}</label>
    <select id={stageId} data-pipeline-jump value={index} onChange={e=>jump(Number(e.currentTarget.value))}>
     {pipelineLabels.map((label,i)=><option value={i} key={label}>{String(i+1).padStart(2,'0')} · {t(label)}</option>)}
    </select>
   </div>
   <div className="pipeline-now" data-pipeline-now>
    <strong>{frameId} · {index+1}/8 · {t(pipelineLabels[index])}</strong>
    <output data-pipeline-event={event??''} data-pipeline-receipts={transport.receipts} data-pipeline-consumed={accepted} data-pipeline-duplicate={duplicate} role="status">
     {event?t(event):shownReason?t(shownReason):null}{event&&shownReason&&shownReason!==event?<> · {t(shownReason)}</>:null}
    </output>
    <div className="pipeline-now-values">{details[index]}</div>
   </div>
  </div>
  <div className="pipeline-board" data-geometry={index<=4}>
   {index<=4&&<PipelineGeometry index={index} progress={progress} replay={replay} snapshot={snapshot}
    onMove={(coneX,coneY)=>{setSettings(old=>({...old,coneX,coneY}));replay.seek(pipelineAnchors[4])}}/>}
   <div className="pipeline-detail">
    {index===0&&<p>{t('One synthetic LiDAR frame enters the pipeline.')}</p>}
    {index===1&&<p>{t('Drop ground and high returns; keep the points in the teaching height range.')}</p>}
    {index===2&&<>
     <p>{t('Group nearby points into cone candidates. The highlighted groups feed the path check.')}</p>
     <details data-pipeline-cloud-compare><summary>{t('Clustering comparison')}</summary>
      <dl className="pipeline-rows">
       <div><dt>KdTree + BFS</dt><dd>{snapshot.cloud.baselineCandidates.length}</dd></div>
       <div><dt>{t('Grid + union–find')}</dt><dd>{snapshot.cloud.gridCandidates.length}</dd></div>
       <div><dt>{t('Members (normalized indices)')}</dt><dd>{snapshot.cloud.sameMembership?'✓':'×'}</dd></div>
       <div><dt>{t('Original return order')}</dt><dd>{snapshot.cloud.sameOrder?'✓':'×'}</dd></div>
       <div><dt>{t('Largest cluster')}</dt><dd>{snapshot.cloud.largestCandidateSize} {t('Points')}</dd></div>
      </dl>
      {snapshot.cloud.status==='dense'&&<p>{t('Dense cluster: nearby groups merge.')}</p>}
     </details>
    </>}
    {index===3&&<>
     <p>{t('Only an eligible pose sampled before the frame can be selected.')}</p>
     <p>LiDAR: {t('Device time')} {lidarStamp} ms · {t('Arrival')} +{lidarArrival} ms · {t('Decision deadline')} +{state.deadline} ms · {t('Maximum pose age')} {state.settings.age} ms</p>
     <dl className="pipeline-rows">{state.poseRows.map(row=><div key={row.id} data-pipeline-pose={row.id} data-state={row.state} data-selected={pose?.id===row.id}>
      <dt>INS {row.id}</dt><dd>{row.stamp} ms → +{row.arrival} ms · {t(rules[row.state])}{pose?.id===row.id?` · ${t('Selected pose')}`:''}</dd>
     </div>)}</dl></>}
    {index===4&&<>
     <p>{t('Only centreline-to-cone distance is checked here. This is not a vehicle envelope or a closed-loop safety check.')}</p>
     <p>{t('Minimum centreline clearance')}: {threshold.toFixed(2)} m</p>
     <dl className="pipeline-rows">{minima.map((distance,i)=><div key={i}><dt>{t(i===0?'Straight candidate':'Offset candidate')}</dt>
      <dd>{fmt(distance)} m · {state.nearest[i]?`#${state.nearest[i]!.cone+1}`:'—'} · {state.nearest[i]?passedText(pathPass[i]):t('Unavailable')}</dd></div>)}</dl>
     <p>{t('Move synthetic cone')}: ΔX {state.settings.coneX.toFixed(2)} m · ΔY {state.settings.coneY.toFixed(2)} m</p>
     <p><small>{t('Dragging or arrow keys change only the synthetic obstacle, not the cloud.')}</small></p>
    </>}
    {index>=5&&<>
     <strong data-pipeline-verdict={handoff.guarded}>{verdict}</strong>
     <dl className="pipeline-rows">
      <div><dt>{t('Current route')}</dt><dd data-pipeline-route>{handoff.route}</dd></div>
      <div><dt>{t('Validation record')}</dt><dd data-pipeline-proof>{handoff.proof?`${handoff.proof.version} · ${passedText(handoff.proof.passed)}`:'—'}</dd></div>
      <div><dt>{t('Commit eligibility')}</dt><dd data-pipeline-eligible={handoff.eligible}>{t(handoff.eligible?'Eligible':'Commit eligibility revoked')}</dd></div>
      {index>=6&&canPublish&&clockKeys.map(([key,label])=><div key={key}><dt>{t(label)}</dt><dd data-pipeline-clock={key}>{timing[key]} ms</dd></div>)}
      {index>=6&&<div><dt>{t('Published frame')}</dt><dd>{state.published?frameId:'—'}</dd></div>}
      {index>=6&&<div><dt>{t('Queued')}</dt><dd>{transport.enqueued}</dd></div>}
      {index===7&&<div><dt>{t('Acknowledgement')}</dt><dd>{transport.knowledge==='unknown'?t('Unknown'):state.acknowledged?'✓':state.ackLost?'×':'—'}</dd></div>}
     </dl>
     {index===5&&<>
      <ol className="pipeline-recovery-log" data-pipeline-handoff-log>{state.handoffLog.slice(0,state.phase).map(label=><li key={label}>{t(label)}</li>)}</ol>
      <div className="cloud-toggle pipeline-route-select">
       <button type="button" onClick={()=>{replay.seek(pipelineResultAnchor(6));scroll()}}>{t('Show final ruling')}</button>
       <button type="button" onClick={()=>jump(5)}>{t('Replay route handoff')}</button>
      </div>
     </>}
     {index===6&&canPublish&&<figure className="pipeline-clock-graphic">
      <div className="pipeline-clock-strip" role="img" aria-label={t('Compute, wait and delivery on a common timeline')}>
       {[['compute','Compute time'],['wait','Waiting for next tick'],['delay','Publish to receive']].map(([key,label],i)=><span key={key}
        data-clock-segment={key} data-active={i===0?transport.enqueued===0:i===1?transport.enqueued>0&&!state.published:state.published&&transport.receipts===0}
        style={{flexGrow:timing[key as 'compute'|'wait'|'delay']}} title={t(label)}/>)}
      </div>
      <figcaption>{t('Compute time')} {timing.compute} ms · {t('Waiting for next tick')} {timing.wait} ms · {t('Publish to receive')} {timing.delay} ms</figcaption>
     </figure>}
     {index>=6&&canPublish&&<p><small>{t('Scheduler clock')} · {t('Synthetic teaching replay. No vehicle data, live command or measured latency.')}</small></p>}
     {index===7&&canPublish&&<>
      {pipelineFault(mode,fault)==='restart'&&<p>{t('The sender restarts; the receiver’s processed-ID record remains available.')}</p>}
      {transport.reason&&<p className="pipeline-failure">{t(transport.reason)}</p>}
      <ol data-pipeline-recovery-log className="pipeline-recovery-log">{transport.events.map(entry=><li key={entry.kind+entry.at}>{t(entry.label)}</li>)}</ol>
     </>}
     {index>=6&&canPublish&&<div className="pipeline-packet" aria-hidden="true" data-reduced={replay.reduced} data-packet-state={transport.packet} data-packet-progress={transport.packetProgress}>
      <span>{t('Published frame')}</span><i style={{insetInlineStart:`${transport.packetProgress*100}%`}}/><span>{t('Receiver arrivals')}</span>
     </div>}
    </>}
   </div>
  </div>
  <details className="pipeline-extra">
   <summary>{t('F001 stage record')}</summary>
   <ol className="pipeline-record" aria-label={t('F001 stage record')}>
    {pipelineLabels.map((label,i)=><li key={label} data-record-stage={i} data-current={i===index}>
     <button type="button" aria-current={i===index?'step':undefined} onClick={()=>{jump(i);document.getElementById(stageId)?.focus({preventScroll:true})}}>{frameId} · {String(i+1).padStart(2,'0')} · {t(label)}</button>
     <span>{i>index?t('Pending'):i>=6&&!canPublish?<>{t('Skipped')} · {shownReason?t(shownReason):'—'}</>:<>{details[i]}{i===5?<> · {verdict}</>:reason&&i===visibleAfter[reason]?<> · {t(pipelineReasons[reason])}</>:null}</>}</span>
    </li>)}
   </ol>
   {shownReason&&<p className="pipeline-failure">{t('Failure reason')}: {t(shownReason)}</p>}
   <button type="button" className="quiet" onClick={exportRecord}>{t('Download stage record CSV')}</button>
  </details>
  <details className="pipeline-extra">
   <summary>{t('Parameters and fault injection')}</summary>
   <div className="pipeline-options">{options.map(([key,label,unit])=>{
    const [min,max,step]=pipelineLimits[key];
    return <label key={key}><span>{t(label)}</span><input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>changeSetting(key,e.currentTarget.valueAsNumber)}/><output>{settings[key]} {unit}</output></label>
   })}</div>
   <label className="pipeline-fault-select"><span>{t('Fault injection')}</span>
    <select data-pipeline-fault value={pipelineFault(mode,fault)??'none'} onChange={e=>changeFault(e.currentTarget.value as TransportFault)}>
     {transportFaultOptions.map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}
    </select>
   </label>
   <p>{t('Choose a handoff scenario above, then replay the same synthetic frame.')}</p>
   <button type="button" onClick={()=>{setSettings(defaultPipelineSettings);setMode('stable');setFault(undefined);replay.seek(0)}}>{t('Reset parameters')}</button>
  </details>
  <details className="pipeline-extra">
   <summary>{t('Read the measurement notes')}</summary>
   <ul className="pipeline-articles">{pipelineArticles.map(([id,label,slug],i)=><li key={id}><a href={`https://zhangjszs.github.io/blog/${slug}/`}>{String(i+1).padStart(2,'0')} · {t(label)}</a></li>)}</ul>
   <a href="https://zhangjszs.github.io/blog/#ros1-performance-series">{t('Read the measurement notes')}</a>
  </details>
 </section>;
}
