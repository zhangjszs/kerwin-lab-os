import React from 'react';
import type {IconName} from '../core/contracts';
import {Icon} from './Icon';
import grid from './yaru/grid.webp';
import folder from './yaru/folder.webp';
import flask from './yaru/flask.webp?no-inline';
import note from './yaru/note.webp';
import terminal from './yaru/terminal.webp';
import settings from './yaru/settings.webp';
import globe from './yaru/globe.webp';
const artwork:Partial<Record<IconName,string>>={grid,folder,flask,note,terminal,settings,globe};
const toolColors:Partial<Record<IconName,string>>={"perception":"#527430","systemmonitor":"#3d8391","clocks":"#4b729a","imageviewer":"#8e6eac","documentviewer":"#ba5147","softwarecenter":"#ca7036","notifications":"#b08440","engineeringcalc":"#437c79","codeeditor":"#456da6"};
export function AppIcon({name}:{name:IconName}){
  if(toolColors[name])return <svg className="app-icon" data-app-icon={name} viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="9" y="10" width="78" height="80" rx="17" fill="#303030"/><rect x="9" y="6" width="78" height="80" rx="17" fill={toolColors[name]}/><rect x="18" y="17" width="60" height="57" rx="8" fill="#f5f3ed"/><g transform="translate(24 22) scale(3)" color={toolColors[name]}><Icon name={name}/></g></svg>;
  if(name==='contacts'||name==='calculator'||name==='texteditor')return <UtilityIcon name={name}/>;
  if(name==='huatlab')return <HuatLabIcon/>;
  if(name==='engineeringlab')return <EngineeringLabIcon/>;
  if(name==='playground')return <PlaygroundIcon/>;
  if(name==='assistant')return <AssistantIcon/>;
  if(name==='files')return <FilesIcon/>;
  if(name==='graph')return <GraphIcon/>;
  if(name==='mission'||name==='journey')return <ActivityIcon name={name}/>;
  if(name==='robotics'||name==='guidance'||name==='analytics')return <ProjectAppIcon name={name}/>;
  return <img className="app-icon" data-app-icon={name} src={artwork[name]??grid} width={96} height={96} alt="" aria-hidden="true" draggable={false}/>;
}

/** Original Yaru/Suru-inspired artwork. Inline geometry needs no image request,
 * decoding, external font, or shared SVG IDs, including on the first launch. */
function ProjectAppIcon({name}:{name:'robotics'|'guidance'|'analytics'}){
 return <svg className="app-icon" data-app-icon={name} data-inline-project-icon="true" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
  {name==='robotics'?<>
    <rect x="9" y="10" width="78" height="80" rx="17" fill="#163d56"/>
    <rect x="9" y="6" width="78" height="80" rx="17" fill="#246f94"/>
    <path d="M17 23Q17 14 26 14H70Q79 14 79 23V37H17Z" fill="#328aad"/>
    <path d="M29 40L35 28H61L67 40L76 48V66H20V48Z" fill="#f1f4f6"/>
    <path d="M38 32H58L63 42H33Z" fill="#254359"/>
    <path d="M22 58H74V66H22Z" fill="#b7cbd5"/>
    <rect x="25" y="62" width="12" height="12" rx="3" fill="#182b39"/><rect x="59" y="62" width="12" height="12" rx="3" fill="#182b39"/>
    <rect x="26" y="48" width="10" height="6" rx="2" fill="#f4a83b"/><rect x="60" y="48" width="10" height="6" rx="2" fill="#f4a83b"/>
    <path d="M39 22Q48 14 57 22M44 25Q48 21 52 25" fill="none" stroke="#e2f6ff" strokeWidth="3" strokeLinecap="round"/>
  </>:name==='guidance'?<>
    <rect x="9" y="10" width="78" height="80" rx="17" fill="#944128"/>
    <rect x="9" y="6" width="78" height="80" rx="17" fill="#d95b29"/>
    <path d="M17 23Q17 14 26 14H70Q79 14 79 23V34H17Z" fill="#ec7946"/>
    <rect x="20" y="24" width="56" height="48" rx="5" fill="#fff4e6"/>
    <path d="M20 29Q20 24 25 24H71Q76 24 76 29V36H20Z" fill="#663c35"/>
    <circle cx="27" cy="30" r="2" fill="#fff4e6"/><circle cx="34" cy="30" r="2" fill="#fff4e6"/>
    <path d="M48 43L67 50L48 57L29 50Z" fill="#bf4e26"/>
    <path d="M35 55V61Q48 69 61 61V55L48 60Z" fill="#7f382b"/>
  </>:<>
    <rect x="9" y="10" width="78" height="80" rx="17" fill="#4d356c"/>
    <rect x="9" y="6" width="78" height="80" rx="17" fill="#7954a4"/>
    <path d="M17 23Q17 14 26 14H70Q79 14 79 23V34H17Z" fill="#936cc0"/>
    <rect x="19" y="22" width="58" height="50" rx="6" fill="#f5effb"/>
    <path d="M28 62V33M28 62H69" fill="none" stroke="#a89bb8" strokeWidth="2" strokeLinecap="round"/>
    <rect x="33" y="48" width="8" height="14" rx="1" fill="#a17ac5"/><rect x="45" y="40" width="8" height="22" rx="1" fill="#7852aa"/><rect x="57" y="31" width="8" height="31" rx="1" fill="#593b83"/>
    <path d="M34 40L45 33L53 35L65 25" fill="none" stroke="#e66b38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M61 25H65V29" fill="none" stroke="#e66b38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
  </>}
 </svg>;
}

/** Original, locally rendered graph icon, distinct from the official Yaru globe. */
function GraphIcon(){
 return <svg className="app-icon" data-app-icon="graph" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
  <rect x="9" y="10" width="78" height="80" rx="17" fill="#45325f"/>
  <rect x="9" y="6" width="78" height="80" rx="17" fill="#7257a2"/>
  <path d="M17 23Q17 14 26 14H70Q79 14 79 23V37H17Z" fill="#9174bf"/>
  <path d="M48 48L29 31M48 48L67 30M48 48L68 67M48 48L28 67M29 31L67 30M28 67L68 67" stroke="#e6dcf5" strokeWidth="3.5" fill="none"/>
  <circle cx="48" cy="48" r="10" fill="#ff9d59"/>
  <circle cx="29" cy="31" r="7" fill="#f8f1ff"/><circle cx="67" cy="30" r="7" fill="#f8f1ff"/>
  <circle cx="68" cy="67" r="7" fill="#f8f1ff"/><circle cx="28" cy="67" r="7" fill="#f8f1ff"/>
 </svg>
}

/** Original local application artwork, no external asset requests. */
function ActivityIcon({name}:{name:'mission'|'journey'}){
 const mission=name==='mission';
 return <svg className="app-icon" data-app-icon={name} viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
  <rect x="9" y="10" width="78" height="80" rx="17" fill={mission?'#21465c':'#7d3e28'}/>
  <rect x="9" y="6" width="78" height="80" rx="17" fill={mission?'#367da3':'#c36235'}/>
  <path d="M17 23Q17 14 26 14H70Q79 14 79 23V37H17Z" fill={mission?'#5a9abd':'#e08d54'}/>
  {mission?<><rect x="20" y="23" width="56" height="48" rx="6" fill="#e8f5fa"/><path d="M27 59L38 43L47 51L56 33L68 45" fill="none" stroke="#286889" strokeWidth="4" strokeLinejoin="round"/><path d="M27 62H69" stroke="#91b7c9" strokeWidth="2"/><circle cx="68" cy="45" r="4" fill="#e95420"/></>:<><rect x="20" y="23" width="56" height="48" rx="6" fill="#fff1e4"/><path d="M34 30V64M34 36H66M34 48H60M34 60H68" stroke="#9a5035" strokeWidth="3"/><circle cx="34" cy="36" r="5" fill="#e95420"/><circle cx="34" cy="48" r="5" fill="#e95420"/><circle cx="34" cy="60" r="5" fill="#e95420"/></>}
 </svg>
}

function FilesIcon(){return <svg className="app-icon" data-app-icon="files" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="9" y="10" width="78" height="80" rx="17" fill="#85492b"/><rect x="9" y="6" width="78" height="80" rx="17" fill="#cf8842"/><path d="M17 23Q17 14 26 14H70Q79 14 79 23V37H17Z" fill="#e6ac61"/><path d="M20 37V27h21l6 7h29v39H20z" fill="#ffe5b5"/><path d="M25 43h45v24H25z" fill="#d8a369"/><path d="M31 48h11v14H31zM47 48h17v4H47zM47 56h17v4H47z" fill="#fff6e5"/></svg>}

function AssistantIcon(){return <svg className="app-icon" data-app-icon="assistant" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="9" y="10" width="78" height="80" rx="17" fill="#433761"/><rect x="9" y="6" width="78" height="80" rx="17" fill="#69559b"/><path d="M17 23Q17 14 26 14H70Q79 14 79 23V37H17Z" fill="#8c78b5"/><path d="M23 27h50a5 5 0 0 1 5 5v29a5 5 0 0 1-5 5H45L30 77V66h-7a5 5 0 0 1-5-5V32a5 5 0 0 1 5-5z" fill="#f7f1ff"/><circle cx="48" cy="46" r="11" fill="none" stroke="#69559b" strokeWidth="4"/><path d="m56 54 10 10" stroke="#69559b" strokeWidth="4" strokeLinecap="round"/><path d="m28 37 3-7 3 7 7 3-7 3-3 7-3-7-7-3z" fill="#e95420"/></svg>}

function PlaygroundIcon(){return <svg className="app-icon" data-app-icon="playground" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="9" y="10" width="78" height="80" rx="17" fill="#8c351a"/><rect x="9" y="6" width="78" height="80" rx="17" fill="#d95e30"/><rect x="19" y="18" width="58" height="54" rx="8" fill="#fff2e8"/><path d="M27 61H69M27 61V25M28 52L40 52 40 37 52 37 52 46 64 31" fill="none" stroke="#ad4022" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="64" cy="31" r="5" fill="#6b963b"/></svg>}

function EngineeringLabIcon(){return <svg className="app-icon" data-app-icon="engineeringlab" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="9" y="10" width="78" height="80" rx="17" fill="#254c68"/><rect x="9" y="6" width="78" height="80" rx="17" fill="#427ea3"/><rect x="18" y="18" width="60" height="54" rx="7" fill="#e7f4fc"/><path d="M48 18V72M18 43H48" stroke="#427ea3" strokeWidth="2"/><circle cx="33" cy="30" r="7" fill="#e95420"/><path d="M24 64L31 51 39 61" stroke="#427ea3" strokeWidth="3" fill="none"/><path d="M55 59V46H61V59M65 59V31H71V59" stroke="#427ea3" strokeWidth="4" fill="none"/></svg>}

/** Original local utility artwork, in the existing Yaru-inspired palette. */
function UtilityIcon({name}:{name:'contacts'|'calculator'|'texteditor'}){
 const colors={contacts:['#8e4229','#c76542'],calculator:['#255c58','#438e88'],texteditor:['#224a6b','#397ba7']}[name];
 return <svg className="app-icon" data-app-icon={name} viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
  <rect x="9" y="10" width="78" height="80" rx="17" fill={colors[0]}/><rect x="9" y="6" width="78" height="80" rx="17" fill={colors[1]}/>
  {name==='contacts'?<><rect x="20" y="18" width="56" height="55" rx="7" fill="#fff5ec"/><circle cx="48" cy="35" r="10" fill={colors[1]}/><path d="M29 61q0-14 19-14t19 14v4H29z" fill={colors[1]}/></>:name==='calculator'?<><rect x="24" y="16" width="48" height="60" rx="7" fill="#eaf4ef"/><rect x="30" y="23" width="36" height="14" rx="3" fill="#295852"/>{[0,1,2].flatMap(row=>[0,1,2].map(col=><rect key={row+'-'+col} x={30+col*13} y={43+row*9} width="10" height="6" rx="1.5" fill={row===2&&col===2?'#e95420':'#57918b'}/>))}</>:<><path d="M25 16h31l15 15v43H25z" fill="#eaf4fc"/><path d="M56 16v15h15" fill="#a2c6e0"/><path d="M33 40h29M33 49h29M33 58h21" stroke="#397ba7" strokeWidth="4" strokeLinecap="round"/></>}
 </svg>;
}

function HuatLabIcon(){return <svg className="app-icon" data-app-icon="huatlab" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><rect x="7" y="10" width="82" height="80" rx="18" fill="#183348"/><rect x="7" y="6" width="82" height="80" rx="18" fill="#35738e"/><rect x="19" y="17" width="58" height="44" rx="8" fill="#e8dcc0"/><rect x="25" y="23" width="46" height="31" rx="4" fill="#10324d"/><path d="M31 46Q47 45 60 31" stroke="#76d5ee" strokeWidth="3" fill="none"/><path d="M42 64h12v5h9v5H33v-5h9z" fill="#e8dcc0"/><circle cx="71" cy="57" r="2" fill="#226539"/></svg>}
