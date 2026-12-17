import React,{useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {frame,kept,candidates} from './point-cloud-lesson';
import {coneCenters,paths} from './path-clearance-lesson';
import {poseSamples} from './pose-sync-lesson';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import {pipelineAnchors,pipelineAt,type PipelineMode} from './pipeline-lesson';
import './pipeline-lesson.css';

const labels=['Raw returns','Height filter','Cone clusters','Pose matching','Path clearance','Route handoff','Publish to receive','Restart and retry'] as const;
const blurbs=[
 'One synthetic LiDAR frame enters the pipeline.',
 'Drop ground and high returns; keep the points in the teaching height range.',
 'Group nearby points into cone candidates. The highlighted groups feed the path check.',
 'Only an eligible pose sampled before the frame can be selected.',
 'The direct path misses the clearance target. The offset path passes the centreline check.',
 'A passing result is valid only for the same route version and current eligibility.',
 'A ready command waits for its publish tick, then reaches the receiver.',
 'The receiver has already recorded F001. A retry with the same ID is not a second acceptance.',
] as const;
const modes=[['stable','Keep the same route'],['replace','Replace route mid-check'],['revoke','Revoke eligibility'],['restart','Retry after lost acknowledgement']] as const;
const colors=['#fdac70','#8ac5ff','#ffb4cc','#a0e8d0','#e7d977','#afa8ff','#b5e68e'];
const keep=new Set(kept);
const cluster=new Map(candidates.flatMap((group,j)=>group.map(i=>[i,j] as const)));
const sx=(x:number)=>150+x*39;
const sy=(y:number)=>239-y*23;
const poly=(i:number)=>paths[i].map(([x,y])=>sx(x)+','+sy(y)).join(' ');

export default function PipelineWalkthrough({visible,headingId}:{visible:boolean;headingId:string}){
 const {t}=useLanguage();
 const [mode,setMode]=useState<PipelineMode>('stable');
 const replay=useLessonReplay(visible,0,12600);
 const state=pipelineAt(replay.position,mode);
 const {index,stage,frameId,progress,pose,minima,handoff,accepted,duplicate,timing,canPublish}=state;
 const motion=replay.reduced||!replay.playing&&progress===0?1:progress;
 const result=accepted?'Received once':index>=6?(canPublish?'Waiting for receipt':'Not published'):handoff.guarded==='mismatch'?'Blocked: different route version':handoff.guarded==='revoked'?'Blocked: eligibility revoked':'Allowed in this simulation';
 const summary=index===7&&!duplicate?(accepted?'The receiver recorded F001 once.':'No frame reached the receiver.'):index===6&&!canPublish?'No output is published after a blocked handoff.':blurbs[index];
 return <section id="perception-pipeline" className="cloud-lesson pipeline-lesson" aria-labelledby={headingId} data-pipeline-stage={stage} data-pipeline-playing={replay.playing}>
  <header><p className="cloud-eyebrow">ROS 1 / F001 · 01–08</p>
   <h2 id={headingId} tabIndex={-1}>{t('One frame through the full pipeline')}</h2>
   <p>{t('Synthetic teaching replay. No vehicle data, live command or measured latency.')}</p>
  </header>
  <div className="cloud-toggle" role="group" aria-label={t('Handoff scenarios')}>
   {modes.map(([key,label])=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>{setMode(key);replay.seek(0)}}>{t(label)}</button>)}
  </div>
  <LessonTransport replay={replay} anchors={pipelineAnchors} playLabel="Play full pipeline"/>
  <ol className="pipeline-stages">
   {labels.map((label,i)=><li key={label}><button type="button" data-pipeline-step={i} aria-current={i===index?'step':undefined} data-done={i<index} onClick={()=>replay.seek(pipelineAnchors[i])}><small>{String(i+1).padStart(2,'0')}</small>{t(label)}</button></li>)}
  </ol>
  <div className="pipeline-board">
   <svg viewBox="0 0 300 242" role="img" aria-label={t(labels[index])}>
    <rect width="300" height="242" rx="12" fill="#152231"/>
    {Array.from({length:10},(_,i)=><path key={i} d={`M12 ${239-i*23}H288`} stroke="#26394d"/>)}
    <path d="M150 14V239" stroke="#49647b" strokeDasharray="4 6"/>
    {frame.map(([x,y],i)=>{
     const group=cluster.get(i);
     const alpha=index===0?(y<1+motion*9 ? .95 : .14):index===1?(keep.has(i)?1:Math.max(.11,1-motion*1.8)):index<4?(keep.has(i) ? .85 : .08):.14;
     return <circle key={i} cx={sx(x)} cy={sy(y)} r={index>=2&&group!==undefined?3:2} opacity={alpha} fill={index>=2&&group!==undefined?colors[group]:'#b3d5e4'}/>;
    })}
    {index===0&&<path d={`M18 ${sy(1+motion*9)}H282`} stroke="#89e7ff" strokeWidth="2"/>}
    {index>=2&&coneCenters.map(([x,y],i)=><circle key={i} cx={sx(x)} cy={sy(y)} r={index===2&&i===Math.floor(motion*coneCenters.length)?10:7} fill="none" stroke={colors[i]} strokeWidth="1.5"/>)}
    {index>=4&&<>
     <polyline points={poly(0)} fill="none" stroke="#ff9e91" strokeWidth="2.3" strokeDasharray="4 5"/>
     <polyline points={poly(1)} fill="none" stroke="#a9eea4" strokeWidth="3"/>
     {index===4&&<circle cx={sx(-.58)} cy={sy(3.4+1.3*motion)} r="4" fill="#e4ffdf"/>}
    </>}
    <path d="M150 221l-5 9h10z" fill="#faf4cf"/>
    <text x="15" y="23" fill="#e0eaf0" fontSize="12" fontFamily="monospace">{frameId} / LiDAR</text>
   </svg>
   <div className="pipeline-detail">
    <p className="cloud-eyebrow">{frameId} / {String(index+1).padStart(2,'0')}</p>
    <h3>{t(labels[index])}</h3><p>{t(summary)}</p>
    <div className="pipeline-metrics">
     {index<=2&&<strong>{index===0?state.rawCount:index===1?state.keptCount:state.clusterCount}</strong>}
     {index===3&&<strong>INS {pose?.id} · {pose?.stamp} ms</strong>}
     {index===4&&<strong><span className="pipeline-reject">{minima[0].toFixed(2)} m ×</span>{' / '}<span className="pipeline-pass">{minima[1].toFixed(2)} m ✓</span></strong>}
     {index===5&&<strong>{handoff.route} / V17 · PASS</strong>}
     {index===3&&<svg className="pipeline-pose" viewBox="0 0 250 45" aria-hidden="true">
      <path d="M16 24H233" stroke="#68889e"/><path d="M191 13V34" stroke="#bddce9" strokeDasharray="3 3"/>
      {poseSamples.map(sample=>{const x=191+sample.stamp*8,active=sample.id===pose?.id;
       return <g key={sample.id} opacity={active?1:.45}><circle cx={x} cy="24" r={active?5+2*motion:4} fill={active?'#a5f1d7':'#bfd5df'}/><text x={x} y={sample.id==='C'?43:12} textAnchor="middle">{sample.id}</text></g>;
      })}
     </svg>}
     {index>=6&&canPublish&&<div className="pipeline-wire" data-retry={duplicate} aria-hidden="true"><span style={{insetInlineStart:`${(index===7&&!duplicate?1:Math.min(motion/.8,1))*100}%`}}/></div>}
     {index===6&&canPublish&&<strong>{timing.publish} ms → {timing.receive} ms <small>({t('Scheduler clock')})</small></strong>}
     {index>=5&&<output data-pipeline-receipts={accepted} data-pipeline-duplicate={duplicate}>{t(result)}{duplicate?' · F001 × 1':''}</output>}
    </div>
   </div>
  </div>
  <a href="https://zhangjszs.github.io/blog/#ros1-performance-series">{t('Read the measurement notes')}</a>
 </section>;
}
