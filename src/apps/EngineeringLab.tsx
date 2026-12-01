import React from 'react';
import type {AppContext} from '../core/contracts';
import {useLanguage} from '../core/i18n';
import {projects} from '../registry/apps';
import {experiments} from '../registry/experiments';
import {rosEvidence} from '../registry/benchmark-evidence';
import {baseline,profiler,benchmarkComparison,trackCones} from '../registry/benchmark-data';
import {Icon} from '../design-system/Icon';
import './engineering-lab.css';

const physics=projects.find(p=>p.id==='physvis')!;
const robotics=projects.find(p=>p.id==='ros2')!;
// The archived track is immutable; compute its projection once, not on rerender.
const minX=Math.min(...trackCones.map(c=>c.x)),maxX=Math.max(...trackCones.map(c=>c.x));
const minY=Math.min(...trackCones.map(c=>c.y)),maxY=Math.max(...trackCones.map(c=>c.y));
const scale=Math.min(510/(maxX-minX||1),235/(maxY-minY||1));
const mapX=(x:number)=>20+(510-(maxX-minX)*scale)/2+(x-minX)*scale;
const mapY=(y:number)=>20+(235-(maxY-minY)*scale)/2+(maxY-y)*scale;
// Upstream cone_types.h: 0=blue, 1=yellow, 2=large yellow, 3=red.
// Trackdrive uses blue on the left and yellow on the right; marker types 2/3 are
// represented together in purple, not claimed as present in this archived CSV.
const coneLegend=[
 {key:'left',color:'#5c97db',label:'Left boundary (type 0)'},
 {key:'right',color:'#e0a82e',label:'Right boundary (type 1)'},
 {key:'marker',color:'#9c77c5',label:'Marker cones (types 2 / 3: large yellow / red)'}
] as const;
function TrackGeometry(){
 const {t}=useLanguage();
 return <figure className="lab-track">
  <svg viewBox="0 0 550 310" role="img" aria-label={t('Archived simulated cone layout')}><rect width="550" height="310" rx="8" fill="currentColor" opacity=".045"/>
   {trackCones.map((c,i)=><circle key={i} data-track-cone={c.type} cx={mapX(c.x)} cy={mapY(c.y)} r="2.5" fill={coneLegend[c.type===0?0:c.type===1?1:2].color}/>)}
   <g data-track-scale="true"><path d={'M20 295h'+scale*5} stroke="currentColor" strokeWidth="2"/><text x="20" y="285" fill="currentColor" fontSize="10">5 m</text></g>
  </svg>
  <figcaption><span>{t('Archived simulated cone layout')}</span><span>{t('{count} cones',{count:trackCones.length})}</span><a href={rosEvidence.track} target="_blank" rel="noopener noreferrer">{t('Source')}</a>
   <ul className="lab-cone-legend">{coneLegend.map(item=><li key={item.key} data-cone-legend={item.key}><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><circle cx="6" cy="6" r="5" fill={item.color}/></svg><span>{t(item.label)}</span></li>)}</ul>
  </figcaption>
 </figure>;
}
function BenchmarkEvidence({openContent}:Pick<AppContext,'openContent'>){
 const {t}=useLanguage();
 const [view,setView]=React.useState<'comparison'|'geometry'>('comparison');
 const number=(v:number,integer=false)=>integer?String(v):Number(v.toFixed(6)).toString();
 return <section className="lab-evidence" aria-labelledby="lab-benchmark-heading">
  <header><span className="eyebrow">{t('Archived simulator records')}</span><h3 id="lab-benchmark-heading">{t('Trackdrive benchmark records')}</h3><p>{t('Published simulator baseline and profiler records; not field measurements.')}</p><p className="muted tiny">Trackdrive · {baseline.trackVersion} · {baseline.controller} · {baseline.sampleCount} / {profiler.sampleCount} {t('Samples')}</p></header>
  <div className="lab-actions"><button aria-pressed={view==='comparison'} className={view==='comparison'?'primary':'quiet'} onClick={()=>setView('comparison')}>{t('Benchmark comparison')}</button><button aria-pressed={view==='geometry'} className={view==='geometry'?'primary':'quiet'} onClick={()=>setView('geometry')}>{t('Track geometry')}</button><button className="quiet" onClick={()=>openContent('graph','resource:trackdrive-benchmarks')}>{t('Knowledge Graph')}</button></div>
  {view==='comparison'?<div className="lab-table-scroll"><table className="lab-benchmark-table"><caption>{t('Same track and controller; archived runs only, not a controlled causal comparison.')}</caption>
   <thead><tr><th scope="col">{t('Metric')}</th><th scope="col">{t('Baseline')}</th><th scope="col">{t('Profiler')}</th><th scope="col">{t('Profiler − baseline')}</th></tr></thead>
   <tbody>{benchmarkComparison.map(row=><tr key={row.key} data-metric={row.key}><th scope="row">{t(row.label)} {row.unit&&<small>({row.unit})</small>}</th><td>{number(row.baseline,!row.unit)}</td><td>{number(row.profiler,!row.unit)}</td><td>{row.delta>0?'+':''}{number(row.delta,!row.unit)}</td></tr>)}</tbody></table></div>:<TrackGeometry/>}
  <p className="muted">{t('Reported collisions and out-of-bounds events are not proof of safe operation. No benchmark was rerun here.')}</p>
  <div className="lab-source-links"><a href={rosEvidence.baseline} target="_blank" rel="noopener noreferrer">{t('Baseline')} JSON</a><a href={rosEvidence.profiler} target="_blank" rel="noopener noreferrer">{t('Profiler')} JSON</a><a href={rosEvidence.track} target="_blank" rel="noopener noreferrer">{t('Track geometry')} CSV</a><a href={rosEvidence.license} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a></div>
  <p className="muted tiny lab-revision">{t('Source revision')}: <code>{rosEvidence.revision}</code></p>
 </section>;
}
export default function EngineeringLab({openApp,openContent}:AppContext){
 const {t}=useLanguage();
 return <div className="engineering-lab">
  <header className="lab-intro"><span className="eyebrow">{t('Research and reproducible evidence')}</span><h2>{t('Engineering Lab')}</h2><p>{t('Explore independent projects, run local models and inspect their published evidence in one workspace.')}</p></header>
  <div className="lab-projects">
   <article className="lab-project-card"><div className="lab-project-heading"><Icon name="flask" size={22}/><div><span className="eyebrow">{t('Scientific simulation')}</span><h3>PhysVis</h3></div></div><p>{t(physics.description)}</p><div className="tags">{physics.tags.map(tag=><span key={tag}>{tag}</span>)}</div><div className="lab-actions"><a className="primary" href={physics.demoUrl} target="_blank" rel="noopener noreferrer">{t('Open online demo')} <Icon name="external" size={13}/></a><button className="quiet" onClick={()=>openContent('explorer',physics.id)}>{t('Projects')}</button><button className="quiet" onClick={()=>openContent('notebook','physics')}>{t('Notebook')}</button></div></article>
   <article className="lab-project-card"><div className="lab-project-heading"><Icon name="robotics" size={22}/><div><span className="eyebrow">{t('Robotics')}</span><h3>{robotics.name}</h3></div></div><p>{t(robotics.description)}</p><div className="tags">{robotics.tags.map(tag=><span key={tag}>{tag}</span>)}</div><div className="lab-actions"><button className="primary" onClick={()=>openContent('explorer',robotics.id)}>{t('Projects')}</button><button className="quiet" onClick={()=>openContent('notebook','robotics')}>{t('Notebook')}</button><button className="quiet" onClick={()=>openContent('graph','project:ros2')}>{t('Knowledge Graph')}</button></div></article>
  </div>
  <section className="lab-evidence"><h3>{t('Interactive engineering experiments')}</h3><p className="muted">{t('Educational models calculated locally, not field measurements.')}</p><div className="lab-experiment-grid">{experiments.map(experiment=><button className="lab-experiment-link" key={experiment.id} onClick={()=>openContent('playground',experiment.id)}><span><strong>{t(experiment.title)}</strong><small>{t(experiment.summary)}</small></span><Icon name="arrow" size={17}/></button>)}</div></section>
  <BenchmarkEvidence openContent={openContent}/>
  <section className="lab-evidence"><h3>{t('Research workspace')}</h3><p className="muted">{t('Open the related tools in separate windows. Heavy computation stays in independent projects.')}</p><div className="lab-actions">{[['graph','Knowledge Graph'],['files','Files'],['assistant','Lab Assistant'],['mission','Mission Control'],['journey','Journey']].map(([id,label])=><button className="quiet" key={id} onClick={()=>openApp(id)}>{t(label)}</button>)}</div></section>
 </div>;
}
