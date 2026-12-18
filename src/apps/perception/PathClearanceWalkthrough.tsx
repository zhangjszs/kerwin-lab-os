import React,{useId,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import {checks,coneCenters,paths,type XY} from './path-clearance-lesson';

const anchors=[0,.25,.5,.75,1] as const;
const xy=([x,y]:XY)=>[190+x*25,243-y*25] as const;
const labels=['Straight candidate','Offset candidate'] as const;
export default function PathClearanceWalkthrough({visible,headingId}:{visible:boolean;headingId?:string}){
 const {t}=useLanguage(),id=useId();
 const [pathId,setPathId]=useState(0),[limit,setLimit]=useState(.55);
 const replay=useLessonReplay(visible,1);
 const path=paths[pathId],measurements=checks[pathId];
 const examined=Math.min(measurements.length,Math.floor(replay.position*measurements.length));
 const through=measurements.slice(0,examined);
 const minimum=through.reduce<(typeof through)[number]|null>((min,row)=>!min||row.distance<min.distance?row:min,null);
 const complete=examined===measurements.length,failed=minimum!==null&&minimum.distance<limit;
 const verdict=failed?'Below the clearance limit':complete?'Passes this centreline check':'Checking route';
 const active=Math.min(path.length-2,examined);
 const phase=replay.reduced?0:Math.min(1,replay.position*measurements.length-active);
 const [sx,sy]=xy(path[active]),[ex,ey]=xy(path[active+1]);
 return <section className="cloud-lesson path-lesson" aria-labelledby={headingId??id}>
  <header><p className="cloud-eyebrow">ROS 1 / 03 · F001</p>
   <h2 id={headingId??id} tabIndex={-1}>{t('Path clearance: why reject a candidate?')}</h2>
   <p>{t('Reuse the cone centres from F001. On each segment, measure the shortest distance from the centreline to a cone centre.')}</p>
  </header>
  <div className="cloud-toggle" role="group" aria-label={t('Route candidates')}>
   {labels.map((label,i)=><button key={label} type="button" aria-pressed={pathId===i} onClick={()=>{setPathId(i);replay.seek(1)}}>{t(label)}</button>)}
  </div>
  <label className="path-limit">{t('Minimum centreline clearance')} <span>{limit.toFixed(2)} m</span>
   <input type="range" min=".25" max="1" step=".05" value={limit} aria-label={t('Minimum centreline clearance')} aria-valuetext={limit.toFixed(2)+' m'} onChange={e=>setLimit(+e.target.value)}/>
  </label>
  <LessonTransport replay={replay} anchors={anchors}/>
  <div className="cloud-grid">
   <figure className="cloud-figure">
    <svg viewBox="0 0 380 256" role="img" aria-label={t('Route segments and nearest cone centre')}>
     <rect width="380" height="256" fill="#111d2b"/>
     {[-3,-2,-1,0,1,2,3].map(n=><path key={n} d={'M'+(190+n*25)+' 18V243'} stroke="#30485f"/>)}
     {[1,2,3,4,5,6,7,8,9].map(n=><path key={n} d={'M114 '+(243-25*n)+'H266'} stroke="#30485f"/>)}
     <text x="95" y="17">y / m</text><text x="273" y="244">x / m</text>
     {coneCenters.map((p,i)=>{
      const [a,b]=xy(p),chosen=i===minimum?.cone;return <g key={i}>
       {chosen&&<circle cx={a} cy={b} r={limit*25} fill="none" stroke={failed?'#ff9d97':'#ffd074'} strokeDasharray="3 3"/>}
       <circle cx={a} cy={b} r={4} fill={chosen?'#ffd074':'#cdddee'}/><text x={a+7} y={b-5}>#{i+1}</text>
      </g>;
     })}
     {path.slice(1).map((point,i)=>{
      const [x1,y1]=xy(path[i]),[x2,y2]=xy(point);
      const done=i<examined,bad=measurements[i].distance<limit;
      return <line key={i} data-path-segment={i} data-path-state={done?(bad?'reject':'pass'):'pending'} x1={x1} y1={y1} x2={x2} y2={y2}
       stroke={done?(bad?'#ff8d86':'#75dfb0'):'#8a9db4'} strokeWidth={done?3:2} strokeDasharray={done?undefined:'4 4'}/>;
     })}
     {minimum&&<line x1={xy(minimum.foot)[0]} y1={xy(minimum.foot)[1]} x2={xy(coneCenters[minimum.cone])[0]} y2={xy(coneCenters[minimum.cone])[1]} stroke="#ffd074" strokeWidth="2"/>}
     {!complete&&<circle cx={sx+(ex-sx)*phase} cy={sy+(ey-sy)*phase} r={4.5} fill="#83eaff" data-path-probe/>}
    </svg>
    <figcaption>F001 · {t('Fixed view · synthetic data')}</figcaption>
   </figure>
   <div className="cloud-readout" aria-live="polite">
    <h3 data-path-verdict={failed?'reject':complete?'pass':'pending'}>{t(verdict)}</h3>
    <p>{t('Segments checked')}: <strong>{examined}/{measurements.length}</strong></p>
    {minimum&&<p>{t('Closest cone')}: <strong>#{minimum.cone+1} · {minimum.distance.toFixed(2)} m</strong></p>}
    <p>{t('Only centreline-to-cone distance is checked here. This is not a vehicle envelope or a closed-loop safety check.')}</p>
    <a href="https://zhangjszs.github.io/blog/ros1-performance-04-validation/">{t('Read the measurement notes')}</a>
   </div>
  </div>
 </section>;
}
