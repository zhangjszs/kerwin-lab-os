import React from 'react';
import type {AppContext} from '../core/contracts';
import {useLanguage} from '../core/i18n';
import {labKinds,filterLabNodes,labNeighbors,labTitle,type LabKind,type LabNode} from '../core/lab';
import {labRegistry,labById,contentHref} from '../registry/lab';
import './knowledge-graph.css';
type Point={x:number;y:number};
const labels:Record<LabKind,string>={project:'Projects',skill:'Skills & technologies',note:'Notebook',research:'Research interests',resource:'Resources',experiment:'Experiments',milestone:'Milestones'};
function initialPositions(){
 const map:Record<string,Point>={};
 const rings=[{kinds:['project','research'],radius:175},{kinds:['note','skill'],radius:335},{kinds:['resource','experiment','milestone'],radius:475}];
 for(const ring of rings){const nodes=labRegistry.nodes.filter(n=>ring.kinds.includes(n.kind));nodes.forEach((node,i)=>{const angle=2*Math.PI*i/nodes.length-Math.PI/2;map[node.id]={x:700+ring.radius*Math.cos(angle),y:525+ring.radius*Math.sin(angle)}})}
 return map;
}
const nodeColor:Record<LabKind,string>={project:'#e95420',skill:'#5589c5',note:'#8c68ae',research:'#55a389',resource:'#8b929d',experiment:'#d1a23a',milestone:'#b66b86'};
export default function KnowledgeGraph({contentSelection,openContent}:AppContext){
 const {t}=useLanguage();
 const [query,setQuery]=React.useState(''),[kind,setKind]=React.useState<LabKind|'all'>('all'),[selected,setSelected]=React.useState<string|null>(contentSelection?.id??null);
 const [positions,setPositions]=React.useState(initialPositions),[pan,setPan]=React.useState<Point>({x:0,y:0}),[zoom,setZoom]=React.useState(1);
 const svg=React.useRef<SVGSVGElement>(null),drag=React.useRef<{pointer:number;id:string|null;last:Point;start:Point;moved:boolean}|null>(null);
 React.useEffect(()=>{setSelected(contentSelection?.id??null)},[contentSelection]);
 const matches=filterLabNodes(labRegistry,query,kind,t),visible=new Set(matches.map(n=>n.id)),node=selected?labById(selected):undefined;
 const related=node?labNeighbors(labRegistry,node.id):[],relatedIds=new Set(related.map(n=>n.id));
 const title=(n:LabNode)=>labTitle(n,t);
 const choose=(id:string)=>{setSelected(id);openContent('graph',id)};
 const point=(e:React.PointerEvent):Point=>{const element=svg.current,ctm=element?.getScreenCTM();if(!element||!ctm)return {x:e.clientX,y:e.clientY};const p=element.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(ctm.inverse())};
 const begin=(e:React.PointerEvent,id:string|null)=>{if(e.button!==0||drag.current)return;e.stopPropagation();const p=point(e);drag.current={pointer:e.pointerId,id,last:p,start:p,moved:false};svg.current?.setPointerCapture(e.pointerId)};
 const move=(e:React.PointerEvent)=>{const current=drag.current;if(!current||current.pointer!==e.pointerId)return;const p=point(e),dx=p.x-current.last.x,dy=p.y-current.last.y;
  if(Math.hypot(p.x-current.start.x,p.y-current.start.y)>4)current.moved=true;
  current.last=p;if(!current.moved)return;
  if(current.id){const id=current.id;setPositions(old=>({...old,[id]:{x:old[id].x+dx/zoom,y:old[id].y+dy/zoom}}))}else setPan(old=>({x:old.x+dx,y:old.y+dy}));
 };
 const finish=(e:React.PointerEvent,cancel=false)=>{const current=drag.current;if(!current||current.pointer!==e.pointerId)return;drag.current=null;if(!cancel&&!current.moved&&current.id)choose(current.id);if(svg.current?.hasPointerCapture(e.pointerId))svg.current.releasePointerCapture(e.pointerId)};
 const zoomBy=(factor:number)=>setZoom(z=>Math.min(3,Math.max(.45,z*factor)));
 const reset=()=>{setPositions(initialPositions());setZoom(1);setPan({x:0,y:0})};
 return <div className="knowledge-graph">
  <div className="graph-toolbar"><h2>{t('Knowledge Graph')}</h2><label>{t('Search graph')}<input value={query} onChange={e=>setQuery(e.target.value)} aria-label={t('Search graph')}/></label><label>{t('Category')}<select aria-label={t('Category')} value={kind} onChange={e=>setKind(e.target.value as LabKind|'all')}><option value="all">{t('All node types')}</option>{labKinds.filter(k=>labRegistry.nodes.some(n=>n.kind===k)).map(k=><option key={k} value={k}>{t(labels[k])}</option>)}</select></label><button onClick={()=>zoomBy(1.25)} aria-label={t('Zoom in')}>+</button><button onClick={()=>zoomBy(.8)} aria-label={t('Zoom out')}>−</button><button onClick={reset}>{t('Reset view')}</button></div>
  <div className="graph-workspace">
   <div className="graph-canvas"><svg ref={svg} viewBox="0 0 1400 1050" tabIndex={0} aria-label={t('Engineering relationships')} onPointerDown={e=>begin(e,null)} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={()=>{drag.current=null}} onKeyDown={e=>{const shift:Record<string,Point>={ArrowLeft:{x:60,y:0},ArrowRight:{x:-60,y:0},ArrowUp:{x:0,y:60},ArrowDown:{x:0,y:-60}};if(shift[e.key]){e.preventDefault();const p=shift[e.key];setPan(old=>({x:old.x+p.x,y:old.y+p.y}))}else if(e.key==='+'||e.key==='-'){e.preventDefault();zoomBy(e.key==='+'?1.25:.8)}}}>
    <g data-graph-transform="true" transform={`translate(${700+pan.x} ${525+pan.y}) scale(${zoom}) translate(-700 -525)`}>
     {labRegistry.edges.filter(edge=>visible.has(edge.from)&&visible.has(edge.to)).map(edge=><line key={JSON.stringify(edge)} x1={positions[edge.from].x} y1={positions[edge.from].y} x2={positions[edge.to].x} y2={positions[edge.to].y} className={selected===edge.from||selected===edge.to?'graph-edge emphasized':'graph-edge'}/>)}
     {matches.map(n=>{const p=positions[n.id],active=selected===n.id,near=relatedIds.has(n.id),radius=n.kind==='project'?17:n.kind==='research'||n.kind==='note'?13:9;
      return <g key={n.id} data-node-id={n.id} role="button" tabIndex={0} aria-label={title(n)} aria-pressed={active} className={'graph-node '+(selected&&!active&&!near?'dimmed ':'')+(active?'selected':'')} transform={`translate(${p.x} ${p.y})`} onPointerDown={e=>begin(e,n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose(n.id)}}}><circle r={radius+12} fill="transparent"/><circle r={radius} fill={nodeColor[n.kind]}/><title>{title(n)}</title>{(active||near||n.kind==='project'||n.kind==='note'||n.kind==='research')&&<text textAnchor="middle" y={radius+22}>{title(n)}</text>}</g>})}
    </g>
   </svg><p className="graph-help">{t('Drag nodes or the background. Use arrow keys to pan and + / − to zoom.')}</p></div>
   <aside className="graph-inspector">
    {node?<section><h3>{title(node)}</h3><span className="muted">{t(labels[node.kind])}</span>{node.summary&&<p>{t(node.summary)}</p>}{node.kind==='skill'&&<p className="muted">{t('Technology tags describe documented usage, not proficiency.')}</p>}
      {node.target&&<button className="primary" onClick={()=>openContent(node.target!.app,node.target!.id)}>{t('Open in OS')}</button>} <a href={contentHref('graph',node.id)} target="_blank" rel="noopener noreferrer">{t('Direct link')}</a>
      <h4>{t('Published evidence')}</h4><ul>{node.sources.map(source=><li key={source}><a href={source} target="_blank" rel="noopener noreferrer">{source}</a></li>)}</ul>
      {!!related.length&&<><h4>{t('Related nodes')}</h4><div className="graph-related-list graph-result-list">{related.map(n=><button key={n.id} onClick={()=>choose(n.id)}>{title(n)}</button>)}</div></>}
    </section>:<p>{t('Select a node to inspect its sources.')}</p>}
    <h3>{t('{count} items',{count:matches.length})}</h3><div className="graph-search-results graph-result-list">{matches.map(n=><button key={n.id} aria-pressed={selected===n.id} onClick={()=>choose(n.id)}><span className="graph-dot" style={{background:nodeColor[n.kind]}}/>{title(n)}</button>)}</div>{!matches.length&&<p>{t('No matching nodes.')}</p>}
   </aside>
  </div>
 </div>
}
