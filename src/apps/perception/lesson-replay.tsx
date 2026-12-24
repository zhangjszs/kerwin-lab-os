import React,{useEffect,useState} from 'react';
import {useLanguage} from '../../core/i18n';

export function useLessonReplay(visible:boolean,initial=0,durationMs=3900){
 const [position,setPosition]=useState(initial),[playing,setPlaying]=useState(false),[reduced,setReduced]=useState(false);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>setReduced(media.matches);
  update();media.addEventListener('change',update);
  return ()=>media.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  const hide=()=>{if(document.hidden)setPlaying(false)};
  document.addEventListener('visibilitychange',hide);
  return ()=>document.removeEventListener('visibilitychange',hide);
 },[]);
 useEffect(()=>{if(!visible)setPlaying(false)},[visible]);
 useEffect(()=>{
  if(!playing||!visible||position>=1||document.hidden)return;
  const origin=performance.now();
  const timer=window.setInterval(()=>{
   if(document.hidden){setPlaying(false);return}
   const value=Math.min(1,position+(performance.now()-origin)/durationMs);
   setPosition(old=>Math.max(old,value===1?1:Math.floor(value*100)/100));
  },40);
  return ()=>window.clearInterval(timer);
  // Seeks always stop playback, so position is sampled only at the start of this run.
 },[playing,visible,durationMs]);
 useEffect(()=>{if(position>=1&&playing)setPlaying(false)},[position,playing]);
 const seek=(value:number)=>{setPlaying(false);setPosition(Math.max(0,Math.min(1,value)))};
 return {position,playing,reduced,seek,toggle:()=>{
  if(playing){setPlaying(false);return}
  if(!visible||document.hidden)return;
  if(position>=1)setPosition(0);
  setPlaying(true);
 }};
}

export function LessonTransport({replay,anchors,playLabel='Play walkthrough',onStart,onStep,allowBack=false}:{allowBack?:boolean;playLabel?:string;onStart?:()=>void;onStep?:()=>void;replay:ReturnType<typeof useLessonReplay>;anchors:readonly number[]}){
 const {t}=useLanguage();
 const {position,playing,reduced,toggle,seek}=replay;
 const previous=allowBack?anchors.filter(value=>value<position-0.000001).at(-1)??0:0;
 const next=anchors.find(value=>value>position+0.000001)??1;
 const display=position>=1?1:reduced?(anchors.filter(value=>value<=position).slice(-1)[0]??0):position;
 return <div className="lesson-transport">
  <div className="cloud-toggle">
   <button type="button" data-lesson-play aria-pressed={playing} onClick={()=>{if(!playing)onStart?.();toggle()}}>{t(playing?'Pause':playLabel)}</button>
   {allowBack&&<button type="button" disabled={position===0} onClick={()=>{onStep?.();seek(previous)}}>{t('Back')}</button>}
   <button type="button" disabled={position>=1} onClick={()=>{onStep?.();seek(next)}}>{t('Advance one step')}</button>
   <button type="button" disabled={position===0&&!playing} onClick={()=>seek(0)}>{t('Reset')}</button>
  </div>
  <progress value={display} max={1} aria-label={t('Walkthrough progress')}/>
 </div>;
}
