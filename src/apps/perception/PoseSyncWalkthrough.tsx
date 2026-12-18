import React,{useId,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {classifyPose,lidarArrival,poseSamples,selectPose,type PoseSample} from './pose-sync-lesson';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import './pose-sync-lesson.css';

const x=(value:number)=>158+6*value;
const signed=(v:number)=>v>0?'+'+v:v<0?'−'+Math.abs(v):'0';
const reasons={future:'After frame timestamp',late:'Arrived after deadline',stale:'Too old',eligible:'Eligible'} as const;
export default function PoseSyncWalkthrough({visible,headingId}:{visible:boolean;headingId?:string}){
 const {t}=useLanguage(),id=useId();
 const [budget,setBudget]=useState(15),[maxAge,setMaxAge]=useState(20);
 const deadline=lidarArrival+budget;
 const replay=useLessonReplay(visible,1);
 const start=-18,span=deadline-start;
 const anchors=[...new Set([start,0,lidarArrival,...poseSamples.flatMap(p=>[p.stamp,p.arrival]),deadline])]
  .filter(n=>n>=start&&n<=deadline).sort((a,b)=>a-b).map(n=>(n-start)/span);
 const progress=replay.reduced?(anchors.filter(n=>n<=replay.position+1e-8).slice(-1)[0]??0):replay.position;
 const now=Math.round((start+progress*span)*1000)/1000;
 const settled=replay.position>=1;
 const immediate=selectPose(poseSamples,lidarArrival,maxAge),selected=now>=lidarArrival?selectPose(poseSamples,now,maxAge):null;
 const result=(p:PoseSample|null)=>p?p.id+' · '+t('Age {n} ms',{n:-p.stamp}):t('No eligible pose');
 return <section className="cloud-lesson pose-lesson" aria-labelledby={headingId??id}>
  <header><p className="cloud-eyebrow">ROS 1 / 02 · F001</p>
   <h2 id={headingId??id} tabIndex={-1}>{t('Pose sync: which observation belongs to this frame?')}</h2>
   <p>{t('Synthetic timeline. LiDAR captures F001 at 0 ms and it arrives at +10 ms. A pose can be measured earlier but arrive later.')}</p>
  </header>
  <LessonTransport replay={replay} anchors={anchors}/>
  <div className="pose-controls">
   <label>{t('Wait budget')} <span aria-hidden="true">{budget} ms</span>
    <input type="range" min="0" max="25" value={budget} aria-valuetext={budget+" ms"} aria-label={t('Wait budget')} onChange={e=>{setBudget(+e.target.value);replay.seek(1)}}/>
   </label>
   <label>{t('Maximum pose age')} <span aria-hidden="true">{maxAge} ms</span>
    <input type="range" min="0" max="25" value={maxAge} aria-valuetext={maxAge+" ms"} aria-label={t('Maximum pose age')} onChange={e=>{setMaxAge(+e.target.value);replay.seek(1)}}/>
   </label>
  </div>
  <div className="cloud-grid">
   <figure className="cloud-figure">
    <svg viewBox="0 0 390 172" role="img" aria-label={t('Device and arrival timeline in milliseconds')}>
     <rect width="390" height="172" fill="#111d2b"/>
     <rect x={x(lidarArrival)} y="28" width={6*budget} height="113" fill="#496582" opacity=".4"/>
     {[-20,-10,0,10,20,30].map(v=><g key={v}><path d={'M'+x(v)+' 28v113'} stroke={v===0?'#afc7df':'#30485f'}/><text x={x(v)} y="156" textAnchor="middle">{signed(v)}</text></g>)}
     <path d={'M'+x(deadline)+' 25v116'} stroke="#ffd074" strokeDasharray="5 3"/>
     <text x={x(deadline)} y="19" textAnchor="middle">{signed(deadline)} ms</text>
     {!settled&&<path data-pose-cursor d={'M'+x(now)+' 27v114'} stroke="#7ee7ff" strokeWidth="2"/>}
     {poseSamples.map(({id,stamp,arrival},i)=>{
      const y=42+i*27,active=selected?.id===id,color=active?'#ffd074':'#9dafc2';
      const received=now>=arrival, sent=now>=stamp;
      return <g key={id} opacity={sent?1:.22}><text x="18" y={y+4}>{id}</text>
       <path d={'M'+x(stamp)+' '+y+'H'+x(arrival)} stroke={color} strokeWidth={active?3:1.5}/>
       <circle cx={x(stamp)} cy={y} r={4} fill="#111d2b" stroke={color} strokeWidth="2"/>
       <rect x={x(arrival)-3} y={y-3} width="6" height="6" fill={received?color:'#111d2b'} stroke={color}/>
       {sent&&!received&&!replay.reduced&&<circle cx={x(now)} cy={y} r="4" fill="#7ee7ff"/>}
      </g>;
     })}
    </svg>
    <figcaption>{t('Circle: device timestamp · Square: arrival · Dashed: decision deadline')}</figcaption>
   </figure>
   <div className="cloud-readout" aria-live="polite">
    <p>{t('Match the newest pose at or before the LiDAR timestamp, received by the deadline and not too old.')}</p>
    <p>{t('No wait')}: <b data-pose-immediate={immediate?.id??''}>{result(immediate)}</b></p>
    <p>{t(settled?'Bounded wait':'Candidate so far')}: <b data-pose-selected={selected?.id??''}>{result(selected)}</b></p>
    {!settled&&<p aria-hidden="true">{signed(Math.round(now))} ms</p>}
    <p>{t('Decision deadline')}: +{deadline} ms</p>
   </div>
  </div>
  <table className="pose-table">
   <thead><tr><th scope="col">INS</th><th scope="col">{t('Device time')}</th><th scope="col">{t('Arrival')}</th><th scope="col">{t('Match decision')}</th></tr></thead>
   <tbody>{poseSamples.map(p=><tr key={p.id} data-pose-row={p.id} data-pose-state={selected?.id===p.id?'selected':classifyPose(p,now,maxAge)}>
    <th scope="row">{p.id}</th><td>{signed(p.stamp)}</td><td>{signed(p.arrival)}</td><td>{t(selected?.id===p.id?(settled?'Selected pose':'Candidate so far'):!settled&&p.arrival>now?'Awaiting arrival':reasons[classifyPose(p,now,maxAge)])}</td>
   </tr>)}</tbody>
  </table>
  <aside className="cloud-evidence">
   <div><p className="cloud-eyebrow">{t('Historical ROS 1 benchmark')}</p><strong className="cloud-metric">121,120 / 121,120</strong></div>
   <div><p>{t('Ten offline replay runs retained every INS message in the isolated history. This does not validate sensor calibration or prove every live deadline was met.')}</p>
    <a href="https://zhangjszs.github.io/blog/ros1-performance-03-pose-sync/">{t('Read the measurement notes')}</a>
   </div>
  </aside>
 </section>;
}
