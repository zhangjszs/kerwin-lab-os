import React,{useId,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import {latencyExample,deliveryMs} from './latency-lesson';

const x=(n:number)=>33+n*7.6;
const stages=['Compute time','Waiting for next tick','Publish to receive'] as const;
const colors=['#98baff','#ffcf72','#67e3c2'];
const cases=['Baseline compute','Faster compute'] as const;
const ticks=[0,20,40];
const format=(n:number)=>n+' ms';

export default function LatencyWalkthrough({visible,headingId}:{visible:boolean;headingId?:string}){
 const {t}=useLanguage(),id=useId();
 const [phase,setPhase]=useState(2);
 const replay=useLessonReplay(visible,1);
 const rows=latencyExample(phase);
 const horizon=Math.max(...rows.map(row=>row.receive));
 const anchors=[...new Set([0,...rows.flatMap(row=>[row.arrival,row.ready,row.publish,row.receive])])].sort((a,b)=>a-b).map(n=>n/horizon);
 const progress=replay.reduced?(anchors.filter(n=>n<=replay.position+1e-8).slice(-1)[0]??0):replay.position;
 const time=progress*horizon;
 const mode=rows[0].publish===rows[1].publish?'same':'earlier';
 return <section className="cloud-lesson latency-lesson" aria-labelledby={headingId??id}>
  <header><p className="cloud-eyebrow">ROS 1 / 05 · F001</p>
   <h2 id={headingId??id} tabIndex={-1}>{t('End-to-end timing: did faster compute catch an earlier tick?')}</h2>
   <p>{t('Synthetic example with one input, a 20 ms publishing cycle and a fixed 2 ms delivery delay. Arrival, publish and receive share one clock.')}</p>
  </header>
  <label className="path-limit">{t('Input arrival within the cycle')} <span aria-hidden="true">{format(phase)}</span>
   <input type="range" min="0" max="19" value={phase} aria-label={t('Input arrival within the cycle')} aria-valuetext={format(phase)} onChange={e=>{setPhase(+e.target.value);replay.seek(1)}}/>
  </label>
  <LessonTransport replay={replay} anchors={anchors}/>
  <figure className="cloud-figure">
   <svg viewBox="0 0 380 139" role="img" aria-label={t('Compute, wait and delivery on a common timeline')}>
    <rect width="380" height="139" fill="#111d2b"/>
    {ticks.map(n=><g key={n}><path d={'M'+x(n)+' 24v90'} stroke="#69829b" strokeDasharray="4 4"/><text x={x(n)} y="17" textAnchor="middle">{format(n)}</text></g>)}
    {rows.map((row,i)=>{
     const y=49+i*45,bounds=[row.arrival,row.ready,row.publish,row.receive];
     return <g key={i}><text x="12" y={y+5}>{i===0?'A':'B'}</text>
      <path d={'M'+x(0)+' '+y+'H'+x(43)} stroke="#263b51" strokeWidth="9"/>
      {colors.map((color,j)=>{
       const width=Math.max(0,Math.min(time,bounds[j+1])-bounds[j])*7.6;
       return <rect key={color} data-latency-bar={i+'-'+j} x={x(bounds[j])} y={y-5} width={width} height="10" fill={color}/>;
      })}
      {time+1e-8>=row.publish&&<circle cx={x(row.publish)} cy={y} r="4" fill="#111d2b" stroke="#fff" strokeWidth="2"/>}
      {time+1e-8>=row.receive&&<rect x={x(row.receive)-3} y={y-3} width="6" height="6" fill={colors[2]}/>}
     </g>;
    })}
    {replay.position<1&&<rect data-latency-cursor x={x(time)} y="25" width="1.5" height="88" fill="#e5f2ff"/>}
   </svg>
   <figcaption className="latency-legend">
    {stages.map((label,i)=><span key={label}><i style={{backgroundColor:colors[i]}} aria-hidden="true"/>{t(label)}</span>)}
    <span>{t('Circle: publish · Square: receive')}</span>
   </figcaption>
  </figure>
  <div className="latency-readouts">
   {rows.map((row,i)=><div key={i} data-latency-case={i}>
    <h3>{i===0?'A':'B'} · {t(cases[i])}</h3>
    <p>{t(stages[0])} {format(row.compute)} · {t(stages[1])} {format(row.wait)} · {t(stages[2])} {format(deliveryMs)}</p>
    <p>{t('Publish at')} <b data-latency-publish>{format(row.publish)}</b> · {t('Receive at')} <b>{format(row.receive)}</b></p>
    <p>{t('End-to-end elapsed')}: <b data-latency-elapsed>{format(row.elapsed)}</b></p>
   </div>)}
  </div>
  <p aria-live="polite" data-latency-mode={mode}><strong>{t(mode==='same'?'Same tick: faster compute only adds waiting.':'Earlier tick: faster compute saves a full cycle.')}</strong></p>
  <aside className="cloud-evidence">
   <div><p className="cloud-eyebrow">{t('Historical ROS 1 benchmark')}</p><strong className="cloud-metric">19.04 ms</strong></div>
   <div><p>{t('P95 optimistic lower bound in the fixed-tick replay with zero compute time. It applies only to that recorded schedule, not to all 50 Hz systems.')}</p>
    <a href="https://zhangjszs.github.io/blog/ros1-performance-02-latency/">{t('Read the measurement notes')}</a>
    <a href="https://zhangjszs.github.io/blog/ros1-performance-05-scheduling/">{t('Native computation and hybrid scheduling')}</a>
   </div>
  </aside>
 </section>;
}
