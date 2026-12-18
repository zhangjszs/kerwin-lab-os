import React,{useMemo,useRef,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {frame} from './point-cloud-lesson';
import type {XY} from './path-clearance-lesson';
import {pipelineLabels,type pipelineSnapshot} from './pipeline-lesson';
import type {useLessonReplay} from './lesson-replay';

const colors=['#fdac70','#8ac5ff','#ffb4cc','#a0e8d0','#e7d977','#afa8ff','#b5e68e'];
const scale=23, sx=(x:number)=>150+x*scale, sy=(y:number)=>239-y*scale;
const svgPoint=([x,y]:XY)=>[sx(x),sy(y)] as const;

export default function PipelineGeometry({index,progress,replay,snapshot,onMove}:{
 index:number;progress:number;replay:ReturnType<typeof useLessonReplay>;snapshot:ReturnType<typeof pipelineSnapshot>;onMove:(x:number,y:number)=>void;
}){
 const {t}=useLanguage();
 const {cloud,coneCenters,originalCenters,geometry,settings}=snapshot;
 const [route,setRoute]=useState(-1);
 const drag=useRef<{id:number;dx:number;dy:number}|null>(null);
 const kept=useMemo(()=>new Set(cloud.kept),[cloud]);
 const cluster=useMemo(()=>new Map(cloud.gridCandidates.flatMap((group,j)=>group.map(i=>[i,j] as const))),[cloud]);
 const point=(evt:React.PointerEvent<SVGCircleElement>)=>{
  const svg=evt.currentTarget.ownerSVGElement,matrix=svg?.getScreenCTM();
  if(!matrix)return null;
  const p=new DOMPoint(evt.clientX,evt.clientY).matrixTransform(matrix.inverse());
  return [(p.x-150)/scale,(239-p.y)/scale] as const;
 };
 const pin=coneCenters[0],base=originalCenters[0];
 const strokeFor=(i:number)=>geometry.passes[i]?'#a9eea4':'#ff9e91';
 const move=(x:number,y:number)=>onMove(Math.max(-2,Math.min(2,Math.round(x*20)/20)),Math.max(-2,Math.min(2,Math.round(y*20)/20)));
 return <div className="pipeline-geometry">
  <svg className="pipeline-scene" viewBox="0 0 300 242" role={index===4?'group':'img'} aria-label={t(pipelineLabels[index])}>
   <rect width="300" height="242" rx="12" fill="#152231"/>
   {Array.from({length:10},(_,i)=><path key={i} d={`M12 ${239-i*23}H288`} stroke="#26394d"/>)}
   <path d="M150 14V239" stroke="#49647b" strokeDasharray="4 6"/>
   {frame.map(([x,y],i)=>{
    const group=cluster.get(i),scan=!replay.reduced&&progress>0&&y>1+progress*9;
    const alpha=index===0?(scan?.17:.95):index===1?(kept.has(i)?1:.24):index<4?(kept.has(i)?.85:.08):.14;
    return <circle key={i} cx={sx(x)} cy={sy(y)} r={index>=2&&group!==undefined?3:2} opacity={alpha}
      fill={index>=2&&group!==undefined?colors[group%colors.length]:index===1&&!kept.has(i)?'#ffb6a8':'#b3d5e4'}/>;
   })}
   {index===0&&!replay.reduced&&(replay.playing||progress>0)&&<path data-pipeline-sweep d={`M18 ${sy(1+progress*9)}H282`} stroke="#89e7ff" strokeWidth="2"/>}
   {index>=2&&(index===4?coneCenters:originalCenters).map(([x,y],i)=><g key={i}><circle cx={sx(x)} cy={sy(y)} r="7" fill="none" stroke={colors[i%colors.length]} strokeWidth="1.5"/>
    {index===2&&<text x={sx(x)+9} y={sy(y)+3} fill={colors[i%colors.length]} fontSize="10">{i+1}</text>}</g>)}
   {index===4&&geometry.paths.map((nodes,i)=>{
    if(route!==-1&&route!==i)return null;
    const nearest=geometry.nearest[i],stroke=strokeFor(i);
    const from=nearest?svgPoint(coneCenters[nearest.cone]):null,to=nearest?svgPoint(nearest.foot):null;
    return <g key={i}><polyline points={nodes.map(p=>svgPoint(p).join(',')).join(' ')} fill="none" stroke={stroke} strokeWidth="2.4" strokeDasharray={i===0?'4 5':undefined}/>
     {from&&to&&nearest&&<><line data-pipeline-clearance={i} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={stroke} strokeWidth="2"/>
     <circle cx={to[0]} cy={to[1]} r="3" fill={stroke}/><text x={from[0]+8} y={from[1]-9-i*9} fontSize="9" fill={stroke}>#{nearest.cone+1} · {nearest.distance.toFixed(2)} m</text></>}
    </g>;
   })}
   {index===4&&pin&&base&&<circle data-pipeline-cone tabIndex={0} role="button" aria-label={t('Move synthetic cone')}
    cx={sx(pin[0])} cy={sy(pin[1])} r="15" fill="transparent" stroke="#e9d46e" strokeDasharray="2 3"
    onKeyDown={evt=>{
     const shifts={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]} as Record<string,number[]>;
     const delta=shifts[evt.key];if(!delta)return;
     evt.preventDefault();evt.stopPropagation();move(settings.coneX+delta[0],settings.coneY+delta[1]);
    }}
    onPointerDown={evt=>{const p=point(evt);if(!p)return;evt.currentTarget.setPointerCapture(evt.pointerId);drag.current={id:evt.pointerId,dx:p[0]-pin[0],dy:p[1]-pin[1]};}}
    onPointerMove={evt=>{const d=drag.current;if(!d||d.id!==evt.pointerId)return;const p=point(evt);if(p)move(p[0]-d.dx-base[0],p[1]-d.dy-base[1]);}}
    onLostPointerCapture={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}/>}
   <path d="M150 221l-5 9h10z" fill="#faf4cf"/>
   <text x="15" y="23" fill="#e0eaf0" fontSize="12" fontFamily="monospace">F001 / LiDAR</text>
  </svg>
  {index===4&&<div className="cloud-toggle pipeline-route-select" role="group" aria-label={t('Route candidates')}>
   {[[-1,'Compare routes'],[0,'Straight candidate'],[1,'Offset candidate']].map(([i,label])=><button type="button" key={i} aria-pressed={route===i} onClick={()=>setRoute(Number(i))}>{t(String(label))}</button>)}
  </div>}
 </div>;
}
