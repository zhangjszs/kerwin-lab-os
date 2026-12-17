import React,{useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {baseline,candidate,candidates,center,frame,kept,radius,sameMembership,type Point} from './point-cloud-lesson';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import './point-cloud-lesson.css';

const labels=['Raw point cloud','After filtering','Cluster candidates'] as const;
const descriptions=[
 'Start with one synthetic LiDAR frame. The grey points include simulated ground and high returns.',
 'Keep points between 0.10 and 0.60 m high. Crosses are removed returns; this teaching height gate is not the ROS 1 SOR filter.',
 'In this example, connect points within 0.45 m in 3D. Keep groups of at least three points and mark their means as candidate positions.',
] as const;
const keptSet=new Set(kept);
const clusterId=new Map(candidates.flatMap((group,i)=>group.map(j=>[j,i] as const)));
const colors=['#ffd074','#7cdbff','#a3e5a2','#ff9ca6','#d4bbff','#6de8d3','#faf3ac'];
const project=([x,y]:Point)=>[190+x*48,244-y*24] as const;

const milestones=[0,.34,.68,1] as const;
export default function PointCloudWalkthrough({headingId,visible}:{headingId:string;visible:boolean}){
 const {t}=useLanguage();
 const replay=useLessonReplay(visible),[picked,setPicked]=useState<number|null>(null);
 const stage=replay.position<.34?0:replay.position<.68?1:2;
 const animated=!replay.reduced&&!milestones.some(n=>Math.abs(n-replay.position)<1e-8);
 const phase=Math.min(1,Math.max(0,(replay.position-milestones[stage])/.26));
 const [method,setMethod]=useState<'tree'|'grid'>('tree'),[step,setStep]=useState(0);
 const groups=method==='tree'?baseline:candidate;
 const group=picked===null?null:candidates[picked];
 const ids=new Set(group??[]);
 const groupCenter=group?center(group):null;
 return <section className="cloud-lesson" aria-labelledby={headingId}>
  <header><p className="cloud-eyebrow">ROS 1 / 01</p>
   <h2 id={headingId} tabIndex={-1}>{t('Point cloud walkthrough')}</h2>
   <p>{t('One fixed synthetic frame, from raw returns to cone candidates. No recorded sensor data.')}</p>
  </header>
  <LessonTransport replay={replay} anchors={milestones}/>
  <div className="cloud-toggle" role="group" aria-label={t('Processing stage')}>
   {labels.map((label,i)=><button key={label} type="button" aria-pressed={stage===i} data-cloud-stage={i} onClick={()=>replay.seek(milestones[i])}>{String(i+1).padStart(2,'0')} · {t(label)}</button>)}
  </div>
  <div className="cloud-grid">
   <figure className="cloud-figure">
    <svg viewBox="0 0 380 250" role="img" aria-label={t('Fixed top-down point cloud in metres')} data-cloud-frame="synthetic-01">
     <rect width="380" height="250" fill="#111d2b"/>
     {[-3,-2,-1,0,1,2,3].map(x=><path key={x} d={'M'+(190+x*48)+' 14V244'} stroke={x===0?'#55738e':'#263b51'}/>)}
     {[1,2,3,4,5,6,7,8,9].map(y=><path key={y} d={'M28 '+(244-y*24)+'H352'} stroke="#263b51"/>)}
     <text x="13" y="18">y / m</text><text x="334" y="240">x / m</text>
     {animated&&stage===0&&<path data-cloud-sweep d={'M28 '+(242-224*phase)+'H352'} stroke="#7cdbff" strokeWidth="1.5" opacity={.5}/>}
     {frame.map((p,i)=>{
      const [x,y]=project(p), rejected=!keptSet.has(i), groupIndex=clusterId.get(i), selected=ids.has(i);
      if(stage===2&&rejected)return null;
      if(stage===1&&rejected)return <path data-cloud-rejected key={i} d={'M'+(x-2)+' '+(y-2)+'l4 4m0 -4l-4 4'} stroke="#8492a0" opacity={animated ? .95-.72*phase : .55}/>;
      return <circle data-cloud-point={i} data-cloud-selected={selected?true:undefined} key={i} cx={x} cy={y}
       r={selected?3.7:stage===2?2.8:2.3} fill={selected?'#fff5c7':stage===2&&groupIndex!==undefined?colors[groupIndex]:'#bbc5d1'}
       opacity={group&&!selected ? .32 : animated&&stage===0&&y<242-224*phase ? .18 : 1}/>;
     })}
     {stage===2&&candidates.map((members,i)=>{
      const [x,y]=project(center(members));
      return <g key={i} data-cloud-marker={i+1} onClick={()=>setPicked(picked===i?null:i)} className="cloud-marker" opacity={animated?Math.max(.15,Math.min(1,phase*2-i*.19)):1}>
       <circle cx={x} cy={y} r={18} fill="transparent"/>
       <circle cx={x} cy={y} r={12} fill="none" stroke={colors[i]} strokeWidth={picked===i?2.5:1}/>
       <text x={x+13} y={y-6}>{'#'+(i+1)}</text>
      </g>;
     })}
    </svg>
    <figcaption>F001 · {t('Fixed view · synthetic data')}</figcaption>
   </figure>
   <div className="cloud-readout">
    <h3>{t(labels[stage])}</h3>
    <p aria-live="polite">{t(descriptions[stage])}</p>
    <div className="cloud-counts"><span>{t('Input points')} <b>{frame.length}</b></span><span>{t('Kept')} <b>{kept.length}</b></span><span>{t('Candidates')} <b>{candidates.length}</b></span></div>
    <div className="cloud-toggle" role="group" aria-label={t('Highlight a candidate')}>
     {candidates.map((_,i)=><button key={i} type="button" aria-label={t('Candidate {number}',{number:i+1})} aria-pressed={picked===i} onClick={()=>setPicked(i===picked?null:i)}>#{i+1}</button>)}
    </div>
    {group&&groupCenter&&<p aria-live="polite" className="cloud-selection">{t('Candidate {number}',{number:(picked??0)+1})} · {t('{count} points',{count:group.length})} · ({groupCenter.map(n=>n.toFixed(2)).join(', ')}) m</p>}
   </div>
  </div>
  <details className="cloud-method">
   <summary>{t('How did clustering get faster?')}</summary>
   <p>{t('The grid only limits where we search. The same 3D distance test still decides every edge.')}</p>
   <div className="cloud-toggle" role="group" aria-label={t('Compare search methods')}>
    <button type="button" aria-pressed={method==='tree'} onClick={()=>{setMethod('tree');setStep(0)}}>KdTree</button>
    <button type="button" aria-pressed={method==='grid'} onClick={()=>{setMethod('grid');setStep(0)}}>{t('Grid + union–find')}</button>
    <button type="button" onClick={()=>setStep((step+1)%3)}>{t('Next explanation step')}</button>
   </div>
   <div className="cloud-grid cloud-algorithm">
    <svg viewBox="0 0 380 125" role="img" aria-label={t('Cross-cell chain: A joins B, B joins C')}>
     <rect width="380" height="125" rx="12" fill="#111d2b"/>
     {method==='grid'&&[53,154,255,356].map(x=><path key={x} d={'M'+x+' 12v100'} stroke="#577992" strokeDasharray="4 4"/>)}
     <rect x="12" y="12" width="356" height="101" rx="7" fill="none" stroke={step===2?'#ffd074':'transparent'}/>
     {step===0&&method==='tree'&&<circle cx="127" cy="62" r="102" fill="none" stroke="#577992" />}
     {step>=1&&<path d="M127 62H289" fill="none" stroke="#7cdbff" strokeWidth="3"/>}
     {[127,208,289].map((x,i)=><g key={x}><circle cx={x} cy="62" r="9" fill={step===2?'#ffd074':'#e4eff9'}/><text x={x} y="91" textAnchor="middle">{'ABC'[i]}</text></g>)}
    </svg>
    <div aria-live="polite">
     <p>{step===0?(method==='tree'?t('Query neighbours around A by radius.'):t('Look in the current and neighbouring cells.')):step===1?t('Accept A–B and B–C. A–C exceeds the radius.'):t('A, B and C end up in one connected component.')}</p>
     <p><strong>{t('Groups on this frame')}: {groups.length}</strong> · r = {radius} m</p>
     {sameMembership&&<p data-cloud-match>{t('Both methods return identical point membership on this teaching frame.')}</p>}
    </div>
   </div>
  </details>
  <aside className="cloud-evidence">
   <div><p className="cloud-eyebrow">{t('Historical ROS 1 benchmark')}</p><strong className="cloud-metric">7.40 → 0.80 ms</strong><p>{t('Clustering P95, fixed-input microbenchmark')}</p></div>
   <div><p>{t('When both filter and clustering candidates were enabled, full software-chain P95 was 51.80 → 52.24 ms and the formal comparison delivered one fewer frame. This is not a browser benchmark or vehicle validation.')}</p>
    <a href="https://zhangjszs.github.io/blog/ros1-performance-01-clustering/">{t('Read the measurement notes')}</a>
   </div>
  </aside>
 </section>;
}
