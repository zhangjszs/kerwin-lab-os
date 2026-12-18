// Native host for the procedural renderer first shipped in the personal portfolio (d238b36).
import React,{useEffect,useId,useRef} from 'react';
import type {PerceptionLink} from '../core/perception-link';
import type {AppContext} from '../core/contracts';
import {useLanguage} from '../core/i18n';
import {createFsacCourse} from './perception/fsac-track';
import PointCloudWalkthrough from './perception/PointCloudWalkthrough';
import PoseSyncWalkthrough from './perception/PoseSyncWalkthrough';
import PathClearanceWalkthrough from './perception/PathClearanceWalkthrough';
import RouteHandoffWalkthrough from './perception/RouteHandoffWalkthrough';
import LatencyWalkthrough from './perception/LatencyWalkthrough';
import PipelineWalkthrough from './perception/PipelineWalkthrough';
import './perception-lab.css';

const course=createFsacCourse('autocross');
const minX=Math.min(...course.cones.map(p=>p.x)),maxX=Math.max(...course.cones.map(p=>p.x));
const minZ=Math.min(...course.cones.map(p=>p.z)),maxZ=Math.max(...course.cones.map(p=>p.z));
const scale=Math.min(760/(maxX-minX),420/(maxZ-minZ));
const point=(p:{x:number;z:number})=>[500+(p.x-(minX+maxX)/2)*scale,275-(p.z-(minZ+maxZ)/2)*scale];
const path=course.samples.map((p,i)=>(i?'L':'M')+point(p).map(n=>n.toFixed(2)).join(',')).join(' ')+'Z';

export default function PerceptionLab({visible,active,openApp,perceptionSelection,perceptionFocusReady=true,openPerceptionLesson}:AppContext){
 const {language,t}=useLanguage(), zh=language.startsWith('zh');
 const id=useId();
 const lessonHeading=useId();
 const pipelineHeading=useId();
 const poseHeading=useId(),clearanceHeading=useId(),handoffHeading=useId(),latencyHeading=useId();
 const introHeading=useId();
 const appliedRequest=useRef<number>();
 const focusLesson=(id:string)=>{
  const heading=document.getElementById(id);
  heading?.scrollIntoView({block:'start'});heading?.focus({preventScroll:true});
 };
 const lessonLink=perceptionSelection?.link;
 const lessonHeadingId=lessonLink?{
  pipeline:pipelineHeading,cloud:lessonHeading,pose:poseHeading,clearance:clearanceHeading,handoff:handoffHeading,latency:latencyHeading,
 }[lessonLink.lesson]:introHeading;
 useEffect(()=>{
  // Desktop owns window selection. This post-paint focus runs after its window focus callback.
  if(!visible||!active||!perceptionFocusReady||appliedRequest.current===perceptionSelection?.request)return;
  const focus=requestAnimationFrame(()=>{
   appliedRequest.current=perceptionSelection?.request;focusLesson(lessonHeadingId);
  });
  return ()=>cancelAnimationFrame(focus);
 },[active,visible,perceptionFocusReady,perceptionSelection?.request,lessonHeadingId]);
 const navigate=(link:PerceptionLink,heading:string)=>{
  if(openPerceptionLesson)openPerceptionLesson(link);
  else focusLesson(heading);
 };
 const comparisonHintId=useId();
 const scanTitleId=useId();
 const defaultMoreControls=useRef(typeof window!=='undefined'&&window.matchMedia('(min-width: 700px)').matches);
 const root=useRef<HTMLDivElement>(null);
 const text=(ch:string,en:string)=>zh?ch:en;
 useEffect(()=>{
  const host=root.current;
  if(!host)return;
  const controller=new AbortController();
  void import('./perception/perception-scene').then(module=>{
   if(!controller.signal.aborted)return module.initScene(host,controller.signal,(ch,en)=>zh?ch:en);
  }).catch(()=>{
   if(!controller.signal.aborted)host.dataset.state='static';
  });
  return ()=>controller.abort();
 },[zh]);
 useEffect(()=>{root.current?.dispatchEvent(new Event('lab-visibility'));},[visible]);
 return <div className="perception-lab">
  <header className="perception-intro">
   <div><h1 id={introHeading} tabIndex={-1}>{t('Driving Perception')}</h1><p>{text('原个人主页的交互演示 · 程序化赛道和预设车辆运动，不是实车数据。','The original portfolio demo · procedural course and preset vehicle motion, not real vehicle data.')}</p></div>
   <div className="scene-buttons">
    <button className="quiet" type="button" onClick={()=>navigate({lesson:'pipeline',step:1,scenario:'stable'},pipelineHeading)}>{t('One frame through the full pipeline')}</button>
    <button className="quiet" type="button" onClick={()=>navigate({lesson:'cloud'},lessonHeading)}>{t('Point cloud walkthrough')}</button>
   <button className="quiet" type="button" onClick={()=>openApp('ros2')}>{text('查看 ROS 2 项目','View ROS 2 project')}</button>
   </div>
  </header>
  <div key={String(zh)} className="perception-scene" ref={root} data-perception-scene data-state="static" data-mode="perception" data-visible={String(visible)}>
   <div className="scene-viewport">
    <svg className="scene-fallback" viewBox="0 0 1000 550" aria-label={text('程序化赛道俯视图','Procedural track overview')} role="img">
     <defs><pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#293025"/></pattern></defs>
     <rect width="1000" height="550" fill={'url(#'+id+')'}/>
     <path d={path} fill="none" stroke="#26321e" strokeWidth={course.width*scale} strokeLinejoin="round"/>
     <path d={path} fill="none" stroke="#ceff56" strokeWidth="1.7" strokeDasharray="6 7"/>
     {course.cones.map(cone=>{const [x,y]=point(cone); return <circle key={cone.id} cx={x} cy={y} r={3} fill={cone.side==='left'?'#ff6458':cone.side==='right'?'#66b9ff':'#f5d35d'}/>;})}
    </svg>
    <canvas className="scene-canvas" aria-hidden="true"/>
    <div className="scene-interaction" data-scene-interaction tabIndex={-1} role="group" aria-label={text('拖动或按方向键旋转视角，按 R 重置','Drag or use arrows to rotate; press R to reset')}/>
    <div className="scene-detection-labels" data-fsac-labels aria-hidden="true"/>
    <span className="scene-pane-title" aria-hidden="true">{t('Road & planning')}</span>
   </div>
   <figure className="scene-scan-pane">
    <canvas data-scene-scan role="img" aria-labelledby={scanTitleId}/>
    <figcaption className="scene-pane-title" id={scanTitleId}>{t('Vehicle-frame point cloud')} <small>· {t('Simulated returns')}</small></figcaption>
   </figure>
   <div className="scene-controls">
    <div className="scene-toolbar">
     <label>{text('赛道','Course')} <select disabled data-fsac-course aria-label={text('选择赛道','Select course')} defaultValue="autocross">
      <option value="autocross">{text('高速循迹','Autocross')}</option><option value="skidpad">{text('八字环绕','Skidpad')}</option><option value="acceleration">{text('直线加速','Acceleration')}</option>
     </select></label>
     <button type="button" data-scene-pause aria-pressed="false" disabled><span data-scene-pause-label>{text('暂停','Pause')}</span></button>
    </div>
    <div className="scene-buttons" role="group" aria-label={t('Simulation frame comparison')}>
     <button type="button" data-scene-step disabled>{t('Next observation frame')}</button>
     <output data-scene-observation aria-live="off" aria-label={t('Observation time')}>—</output>
    </div>
    <section className="scene-comparison" aria-label={t('Start with raw returns and cone clusters.')}>
     <p className="scene-caption" id={comparisonHintId}><strong>{t('Start with raw returns and cone clusters.')}</strong>{' '}{t('Toggle the two layers on the same course to see how scattered points become cone groups.')}</p>
     <p className="scene-caption">{t('Pause to compare raw returns, cone clusters and planning at the same instant. Each step advances the simulation by 0.125 s.')}</p>
     <div className="scene-buttons" role="group" aria-label={text('感知显示层','Perception layers')} aria-describedby={comparisonHintId}>
      <button type="button" data-fsac-layer="raw" aria-pressed="false" disabled>{text('原始回波','Raw returns')}</button>
      <button type="button" data-fsac-layer="clusters" aria-pressed="true" disabled>{text('锥桶聚类','Cone clusters')}</button>
     </div>
    </section>
    <details className="scene-more" open={defaultMoreControls.current}>
     <summary>{t('More controls')}</summary>
     <div className="scene-advanced">
      <div className="scene-buttons" role="group" aria-label={text('演示模式','Simulation mode')}>
       <button type="button" data-scene-mode="perception" aria-pressed="true" disabled>{text('感知','Perception')}</button>
       <button type="button" data-scene-mode="planning" aria-pressed="false" disabled>{text('规划','Planning')}</button>
       <button type="button" data-scene-mode="orbit" aria-pressed="false" disabled>{text('轨道','Orbit')}</button>
      </div>
      <div className="scene-buttons" data-scene-layers>
       <button type="button" data-fsac-layer="map" aria-pressed="false" disabled>{text('累计地图','Accumulated map')}</button>
       <button type="button" data-fsac-follow aria-pressed="true" disabled>{text('跟车视角','Follow car')}</button>
       <button type="button" data-fsac-reset disabled>{text('重放','Replay')}</button>
      </div>
      <label>{text('演示速度','Speed')} <input type="range" min="0.25" max="2" step="0.25" defaultValue="1" data-scene-speed disabled/><output data-scene-speed-value>1×</output></label>
     </div>
    </details>
    <div className="scene-counts">
     <span>{text('视域','Visible cones')} <strong data-fsac-visible>—</strong></span>
     <span>{text('累计','Mapped cones')} <strong data-fsac-known>—</strong></span>
     <span>{text('总数','Total cones')} <strong data-fsac-total>—</strong></span>
     <span>{text('局部轨迹','Local plan')} <strong data-fsac-lookahead>—</strong></span>
    </div>
    <p className="scene-caption" aria-live="polite"><strong data-scene-kicker>01 / CONE PERCEPTION</strong> <span data-scene-caption/></p>
   </div>
   <p className="scene-status" data-scene-status role="status">{text('静态赛道预览 · 左红、右蓝、停车黄','Static track preview · red left, blue right, yellow stop area')}</p>
  </div>
  <PipelineWalkthrough key={lessonLink?.lesson==='pipeline'?perceptionSelection?.request:'pipeline'} visible={visible} headingId={pipelineHeading} link={lessonLink?.lesson==='pipeline'?lessonLink:undefined}/>
  <PointCloudWalkthrough headingId={lessonHeading} visible={visible}/>
  <PoseSyncWalkthrough headingId={poseHeading} visible={visible}/>
  <PathClearanceWalkthrough headingId={clearanceHeading} visible={visible}/>
  <RouteHandoffWalkthrough headingId={handoffHeading} visible={visible}/>
  <LatencyWalkthrough headingId={latencyHeading} visible={visible}/>
  <p><a href="https://zhangjszs.github.io/blog/#ros1-performance-series">{t('Read the measurement notes')} · ROS 1 (01–06)</a></p>
 </div>;
}
