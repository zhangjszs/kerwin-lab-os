import React from 'react';
import {useLanguage} from '../core/i18n';
import type {AppContext} from '../core/contracts';
import {apps,appById} from '../registry/apps';
import {AppIcon} from '../design-system/AppIcon';
import {elapsedMs,countdownMs,clockText,timerDuration} from '../core/engineering-tools';
import './utilities.css';
import './desktop-tools.css';

function browserMetrics(){
 const memory=(performance as Performance&{memory?:{usedJSHeapSize?:number}}).memory?.usedJSHeapSize;
 return {online:navigator.onLine,cores:navigator.hardwareConcurrency||null,heap:typeof memory==='number'&&Number.isFinite(memory)&&memory>=0?Math.round(memory/1048576):null,width:window.innerWidth,height:window.innerHeight,uptime:performance.now()};
}
export function SystemMonitor({desktopInfo,visible}:AppContext){
 const {t}=useLanguage();const [metrics,setMetrics]=React.useState(browserMetrics);
 React.useEffect(()=>{if(!visible)return;const refresh=()=>setMetrics(browserMetrics());refresh();const id=window.setInterval(refresh,1000);return()=>window.clearInterval(id)},[visible]);
 const rows=[['Connection',t(metrics.online?'Online':'Offline')],['Logical processors',metrics.cores??t('Data unavailable')],['JavaScript heap (MiB)',metrics.heap??t('Data unavailable')],['Viewport',metrics.width+' × '+metrics.height],['Page uptime',clockText(metrics.uptime)],['Open windows',desktopInfo?.windows.length??t('Data unavailable')]];
 return <div className="utility-app"><h2>{t('System Monitor')}</h2><p className="muted">{t('Browser metrics only; no host CPU or RAM utilization.')}</p><dl className="tool-metrics">{rows.map(([label,value])=><div key={label}><dt>{t(String(label))}</dt><dd>{value}</dd></div>)}</dl>
 <h3>{t('Open windows')}</h3><div className="tool-list">{desktopInfo?.windows.map(w=><div key={w.appId}><AppIcon name={appById(w.appId)?.icon??'grid'}/><span>{t(appById(w.appId)?.name??w.appId)}</span><small>{t(w.minimized?'Minimized':w.appId===desktopInfo.active?'Active':'Open')}</small></div>)}</div></div>;
}

const zones=['UTC','Asia/Shanghai','Asia/Tokyo','Europe/London','America/New_York','America/Los_Angeles'];
export function Clocks({visible,notifyTimer}:AppContext){
 const {t,language}=useLanguage();const [zone,setZone]=React.useState('Asia/Shanghai'),[now,setNow]=React.useState(()=>performance.now()),[date,setDate]=React.useState(()=>new Date());
 const [start,setStart]=React.useState<number|null>(null),[accumulated,setAccumulated]=React.useState(0),[seconds,setSeconds]=React.useState('60'),[deadline,setDeadline]=React.useState<number|null>(null),[remaining,setRemaining]=React.useState(0),[timerError,setTimerError]=React.useState(false);
 const [hasStarted,setHasStarted]=React.useState(false);
 const notified=React.useRef(false);
 React.useEffect(()=>{if(!visible&&deadline===null&&start===null)return;const tick=()=>{setNow(performance.now());setDate(new Date())};tick();const id=window.setInterval(tick,250);return()=>window.clearInterval(id)},[visible,deadline,start]);
 React.useEffect(()=>{if(deadline!==null&&now>=deadline&&!notified.current){notified.current=true;setDeadline(null);setRemaining(0);notifyTimer?.()}},[deadline,now,notifyTimer]);
 const watch=elapsedMs(now,start,accumulated);
 let left=countdownMs(now,deadline,remaining);
 if(!hasStarted&&deadline===null&&remaining===0){
  try{left=timerDuration(seconds)}catch{/* Invalid input stays at 00:00:00 until corrected. */}
 }
 function toggleWatch(){const timestamp=performance.now();setNow(timestamp);if(start===null)setStart(timestamp);else{setAccumulated(elapsedMs(timestamp,start,accumulated));setStart(null)}}
 function toggleTimer(){const timestamp=performance.now();setNow(timestamp);if(deadline!==null){setRemaining(countdownMs(timestamp,deadline,remaining));setDeadline(null);return}try{const duration=remaining>0?remaining:timerDuration(seconds);notified.current=false;setDeadline(timestamp+duration);setRemaining(duration);setHasStarted(true);setTimerError(false)}catch{setTimerError(true)}}
 return <div className="utility-app"><h2>{t('Clocks')}</h2><section className="tool-panel"><h3>{t('World clock')}</h3><label className="utility-field">{t('Time zone')}<select value={zone} onChange={e=>setZone(e.target.value)}>{zones.map(z=><option key={z}>{z}</option>)}</select></label><div className="tool-time">{new Intl.DateTimeFormat(language,{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(date)}</div><p>{new Intl.DateTimeFormat(language,{timeZone:zone,dateStyle:'full'}).format(date)}</p></section>
 <section className="tool-panel"><h3>{t('Stopwatch')}</h3><output className="tool-time" data-clock="stopwatch">{clockText(watch)}</output><div className="utility-actions"><button className="primary" onClick={toggleWatch}>{t(start===null?'Start':'Pause')}</button><button className="quiet" onClick={()=>{setStart(null);setAccumulated(0)}}>{t('Reset')}</button></div></section>
 <section className="tool-panel"><h3>{t('Timer')}</h3><label className="utility-field">{t('Duration (seconds)')}<input type="number" min={1} max={86400} step={1} value={seconds} onChange={e=>{setSeconds(e.target.value);setRemaining(0);setDeadline(null);setHasStarted(false);setTimerError(false)}}/></label><output className="tool-time" data-clock="timer">{clockText(Math.ceil(left/1000)*1000)}</output>{timerError&&<p role="alert">{t('Invalid duration')}</p>}<div className="utility-actions"><button className="primary" onClick={toggleTimer}>{t(deadline===null?'Start':'Pause')}</button><button className="quiet" onClick={()=>{setDeadline(null);setRemaining(0);setHasStarted(false);setTimerError(false)}}>{t('Reset')}</button></div><p className="muted">{t('Timers run while this window is open; closing cancels them.')}</p></section></div>;
}

export function SoftwareCenter({desktopInfo,openApp}:AppContext){
 const {t}=useLanguage();const [query,setQuery]=React.useState(''),[category,setCategory]=React.useState('all');
 const entries=apps.filter(app=>(category==='all'||(category==='pinned'?desktopInfo?.pins.includes(app.id):category==='projects'?['project','embed','external'].includes(app.mode):['native','content'].includes(app.mode)))&&[app.id,app.name,app.subtitle,t(app.name),t(app.subtitle)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="utility-app"><h2>{t('Software Center')}</h2><p className="muted">{t('Registered WebOS apps only; no software installation or remote execution.')}</p><label className="utility-field">{t('Search applications')}<input value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="utility-field">{t('Category')}<select value={category} onChange={e=>setCategory(e.target.value)}>{[['all','All applications'],['native','Native tools'],['projects','Projects'],['pinned','Pinned apps']].map(([id,label])=><option key={id} value={id}>{t(label)}</option>)}</select></label>
 <div className="tool-list">{entries.map(app=><article key={app.id}><AppIcon name={app.icon}/><div className="tool-list-copy"><strong>{t(app.name)}</strong><small>{t(app.subtitle)}</small><div className="utility-actions"><button className="quiet" onClick={()=>openApp(app.id)}>{t('Open')}</button><button className="quiet" disabled={!desktopInfo} aria-pressed={desktopInfo?.pins.includes(app.id)??false} onClick={()=>desktopInfo?.togglePin(app.id)}>{t(desktopInfo?.pins.includes(app.id)?'Unpin from Dock':'Pin to Dock')}</button></div></div></article>)}</div>{!entries.length&&<p>{t('No matching applications')}</p>}</div>;
}

const eventLabels={opened:'Window opened',closed:'Window closed',minimized:'Window minimized',restored:'Window restored',pinned:'App pinned',unpinned:'App unpinned',timer:'Timer finished'} as const;
export function Notifications({desktopInfo}:AppContext){
 const {t,language}=useLanguage();const events=desktopInfo?.events??[];
 return <div className="utility-app"><header className="section-title"><h2>{t('Notifications')}</h2><button className="quiet" disabled={!events.length} onClick={()=>desktopInfo?.clearEvents()}>{t('Clear notifications')}</button></header><p className="muted">{t('Local session events only; not system or push notifications.')}</p>{!events.length?<p>{t('No notifications')}</p>:<div className="tool-list">{[...events].reverse().map(event=><article key={event.id}><AppIcon name={appById(event.appId)?.icon??'grid'}/><div className="tool-list-copy"><strong>{t(eventLabels[event.kind])}</strong><span>{t(appById(event.appId)?.name??event.appId)}</span><small><time dateTime={new Date(event.time).toISOString()}>{new Intl.DateTimeFormat(language,{timeStyle:'medium'}).format(event.time)}</time></small></div></article>)}</div>}</div>;
}
