import React from 'react';
import type {AppContext} from '../core/contracts';
import {useLanguage} from '../core/i18n';
import {experiments,isExperimentId,type ExperimentId} from '../registry/experiments';
import {contentHref} from '../registry/lab';
import {projects} from '../registry/apps';
import {planGrid,gridScenarios,simulatePID,defaultPID,type PIDParams} from '../core/experiments';
import {encodePIDPreset,pidControls,pidKeys,pidResultCSV,PID_PRESET_PARAM,readPIDPreset} from '../core/pid-share';
import './playground.css';

const physvis=projects.find(p=>p.id==='physvis');
const gridLabels={corridor:'Wall with opening',open:'Open grid',blocked:'Blocked grid'} as const;
function GridExperiment(){
 const {t}=useLanguage();
 const [scenario,setScenario]=React.useState<keyof typeof gridScenarios>('corridor'),[heuristic,setHeuristic]=React.useState(true);
 const [comparing,setComparing]=React.useState(false);
 const grid=gridScenarios[scenario],result=React.useMemo(()=>planGrid(grid,heuristic),[grid,heuristic]);
 const other=React.useMemo(()=>comparing?planGrid(grid,!heuristic):null,[comparing,grid,heuristic]);
 const aStar=heuristic?result:other,uniform=heuristic?other:result;
 const toggleGap=()=>setScenario(scenario==='blocked'?'corridor':'blocked');
 const reset=()=>{setScenario('corridor');setHeuristic(true);setComparing(false)};
 const point=(p:{x:number;y:number})=>(p.x+.5)*30+','+(p.y+.5)*30;
 return <section className="experiment-model">
  <div className="experiment-metrics" aria-live="polite"><div><span>{t('Path length')}</span><strong data-metric="path">{result.cost??'—'}</strong></div><div><span>{t('Expanded nodes')}</span><strong data-metric="expanded">{result.visited.length}</strong></div></div>
  {result.cost===null&&<p role="status">{t('No reachable path.')}</p>}
  <section className="experiment-guide" aria-labelledby="experiment-guide-title">
   <div><span className="eyebrow">{t('Start here')}</span><h4 id="experiment-guide-title">{t('Can the robot find a way through?')}</h4><p>{t('Compare two searches on the same grid, then close the gap to see what happens.')}</p></div>
   <div className="experiment-controls">
    <button className={comparing?'quiet':'primary'} aria-pressed={comparing} aria-controls="path-comparison" onClick={()=>setComparing(value=>!value)}>{t('Compare A* and uniform-cost search')}</button>
    {scenario!=='open'&&<button className="quiet" onClick={toggleGap}>{t(scenario==='blocked'?'Reopen the wall gap':'Close the wall gap')}</button>}
   </div>
   <div id="path-comparison" hidden={!comparing} aria-live="polite">
    {comparing&&aStar&&uniform&&<table className="experiment-compare" aria-label={t('Same-grid search comparison')}>
     <thead><tr><th scope="col">{t('Algorithm')}</th><th scope="col">{t('Path length')}</th><th scope="col">{t('Expanded nodes')}</th></tr></thead>
     <tbody><tr data-comparison-algorithm="astar"><th scope="row">A*</th><td>{aStar.cost??'—'}</td><td>{aStar.visited.length}</td></tr><tr data-comparison-algorithm="uniform"><th scope="row">{t('Uniform-cost search')}</th><td>{uniform.cost??'—'}</td><td>{uniform.visited.length}</td></tr></tbody>
    </table>}
   </div>
  </section>
  <svg className="experiment-chart" viewBox={'0 0 '+grid.width*30+' '+grid.height*30} role="img" aria-label={t('Computed path')}>
   {Array.from({length:grid.width*grid.height},(_,i)=>{const x=i%grid.width,y=Math.floor(i/grid.width),same=(p:{x:number;y:number})=>p.x===x&&p.y===y;return <rect key={i} x={x*30+1} y={y*30+1} width={28} height={28} rx={2} className={grid.blocked.some(same)?'experiment-obstacle':result.visited.some(same)?'experiment-visited':'experiment-cell'}/>})}
   {result.path.length>0&&<polyline data-computed-path="true" points={result.path.map(point).join(' ')} fill="none" stroke="#e95420" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"/>}
   <circle cx={(grid.start.x+.5)*30} cy={(grid.start.y+.5)*30} r={7} fill="#168556"/><circle cx={(grid.goal.x+.5)*30} cy={(grid.goal.y+.5)*30} r={7} fill="#8064b4"/>
  </svg>
  <div className="experiment-controls"><label>{t('Scenario')}<select aria-label={t('Scenario')} value={scenario} onChange={e=>setScenario(e.target.value as keyof typeof gridScenarios)}>{Object.entries(gridLabels).map(([id,label])=><option key={id} value={id}>{t(label)}</option>)}</select></label>
   <label>{t('Algorithm')}<select aria-label={t('Algorithm')} value={heuristic?'astar':'uniform'} onChange={e=>setHeuristic(e.target.value==='astar')}><option value="astar">A*</option><option value="uniform">{t('Uniform-cost search')}</option></select></label>
   <button className="quiet" onClick={reset}>{t('Reset experiment')}</button></div>
  <p className="muted">{t('Unit-cost moves in four directions; A* uses Manhattan distance. Green is start, purple is goal, orange is path.')}</p>
 </section>;
}
function PIDExperiment(){
 const {t}=useLanguage();
 const [params,setParams]=React.useState<PIDParams>(()=>readPIDPreset(new URLSearchParams(location.search))??defaultPID);
 const [copiedLink,setCopiedLink]=React.useState('');
 const shareInput=React.useRef<HTMLInputElement>(null);
 const result=React.useMemo(()=>simulatePID(params),[params]);
 const yMax=Math.max(2,params.target,...result.samples.map(s=>s.y))*1.1,yMin=Math.min(0,...result.samples.map(s=>s.y));
 const px=(s:{t:number;y:number})=>(36+s.t*48)+','+(12+(yMax-s.y)/(yMax-yMin)*210);
 const url=new URL(contentHref('playground','pid',new URL(location.pathname,location.origin).href));
 url.searchParams.set(PID_PRESET_PARAM,encodePIDPreset(params));
 const shareUrl=url.href;
 const copyLink=async()=>{
  try{await navigator.clipboard.writeText(shareUrl);setCopiedLink(shareUrl)}
  catch{shareInput.current?.focus();shareInput.current?.select()}
 };
 const exportCSV=()=>{
  const objectUrl=URL.createObjectURL(new Blob([pidResultCSV(params,result)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=objectUrl;link.download='kerwin-pid-v1.csv';
  document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
 };
 return <section className="experiment-model">
  <div className="experiment-controls">{pidKeys.map(k=><label key={k}>{k==='target'?t('Setpoint'):k.toUpperCase()} <output>{params[k].toFixed(2)}</output><input type="range" aria-label={k==='target'?t('Setpoint'):k.toUpperCase()} {...pidControls[k]} value={params[k]} onChange={e=>setParams(p=>({...p,[k]:Number(e.target.value)}))}/></label>)}<button className="quiet" onClick={()=>setParams(defaultPID)}>{t('Reset experiment')}</button></div>
  <svg className="experiment-chart" viewBox="0 0 540 254" role="img" aria-label={t('Computed response')}>
   <path d="M36 12V222H516" fill="none" stroke="currentColor" strokeWidth="1"/>
   {[0,2,4,6,8,10].map(x=><g key={x}><line x1={36+x*48} x2={36+x*48} y1={12} y2={222} stroke="currentColor" opacity=".1"/><text x={36+x*48} y="241" fill="currentColor" fontSize="12" textAnchor="middle">{x}</text></g>)}
   <text x="520" y="241" fontSize="11" fill="currentColor">s</text><text x="4" y="15" fontSize="11" fill="currentColor">{yMax.toFixed(1)}</text><text x="4" y="222" fontSize="11" fill="currentColor">{yMin.toFixed(1)}</text>
   <line x1="36" x2="516" y1={12+(yMax-params.target)/(yMax-yMin)*210} y2={12+(yMax-params.target)/(yMax-yMin)*210} stroke="#8064b4" strokeDasharray="5 4"/>
   <polyline data-computed-response="true" points={result.samples.map(px).join(' ')} fill="none" stroke="#e95420" strokeWidth="2.5"/>
  </svg>
  <div className="experiment-metrics" aria-live="polite"><div><span>{t('Mean absolute error')}</span><strong data-metric="mae">{result.mae.toFixed(3)}</strong></div><div><span>{t('Overshoot')}</span><strong>{result.overshoot.toFixed(1)}%</strong></div><div><span>{t('Final error')}</span><strong data-metric="final-error">{result.finalError.toFixed(3)}</strong></div></div>
  <div className="pid-share">
   <label>{t('PID experiment link')}<input ref={shareInput} value={shareUrl} readOnly onFocus={event=>event.currentTarget.select()}/></label>
   <div className="experiment-controls">
    <button className="quiet" type="button" onClick={()=>void copyLink()}>{t('Copy experiment link')}</button>
    <button className="quiet" type="button" onClick={exportCSV}>{t('Download result CSV')}</button>
   </div>
   <span role="status">{copiedLink===shareUrl?t('Experiment link copied.'):''}</span>
  </div>
  <p className="muted">{t('First-order model, fixed Euler step 0.02 s, 10 s duration, actuator limit ±4. Dashed line is setpoint; orange is response.')}</p>
 </section>;
}
export default function Playground({contentSelection,openContent}:AppContext){
 const {t}=useLanguage();
 const id:ExperimentId=contentSelection&&isExperimentId(contentSelection.id)?contentSelection.id:'astar';
 const experiment=experiments.find(e=>e.id===id)!;
 return <div className="playground">
  <header><span className="eyebrow">{t('Interactive engineering experiments')}</span><h2>{t('Playground')}</h2><p className="muted">{t('Educational models calculated locally, not field measurements.')}</p></header>
  <nav className="experiment-tabs" aria-label={t('Experiments')}>{experiments.map(e=><button className={id===e.id?'primary':'quiet'} aria-pressed={id===e.id} key={e.id} onClick={()=>openContent('playground',e.id)}>{t(e.title)}</button>)}</nav>
  <article key={id} data-experiment-id={id}><header><h3>{t(experiment.title)}</h3><p>{t(experiment.summary)}</p></header>{id==='astar'?<GridExperiment/>:<PIDExperiment/>}
  <section className="experiment-evidence"><h4>{t('Published evidence')}</h4><a href={experiment.source} target="_blank" rel="noopener noreferrer">{t('Source')}</a><button className="quiet" onClick={()=>openContent('explorer',experiment.projectId)}>{t('Projects')}</button><button className="quiet" onClick={()=>openContent('notebook',experiment.noteId)}>{t('Notebook')}</button><button className="quiet" onClick={()=>openContent('graph','experiment:'+id)}>{t('Knowledge Graph')}</button><a href={contentHref('playground',id)} target="_blank" rel="noopener noreferrer">{t('Direct link')}</a></section></article>
  {physvis&&<section className="experiment-evidence"><h4>{physvis.name}</h4><a href={physvis.demoUrl??physvis.url} target="_blank" rel="noopener noreferrer">{t('Open online demo')}</a></section>}
 </div>;
}
