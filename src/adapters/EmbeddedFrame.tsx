import React from 'react';
import type {Theme} from '../core/contracts';
import {BRIDGE_TIMEOUT_MS,createBridgeSession} from '../core/bridge';
import {isIndependentEmbedURL} from '../core/embed-policy';
import {useLanguage} from '../core/i18n';
import {Icon} from '../design-system/Icon';

type Props={url:URL;name:string;standalone:string;theme:Theme;visible:boolean;active:boolean;onExit:()=>void;renderFallback:(retry:()=>void)=>React.ReactNode};
export const EMBED_SANDBOX='allow-scripts allow-same-origin';

// Only EmbedApp's reviewed opt-in may instantiate this component in production.
// This component owns exactly one iframe attempt; unmount or retry releases its resources.
export function EmbeddedFrame({url,name,standalone,theme,visible,active,onExit,renderFallback}:Props){
 const {t}=useLanguage();
 const [attempt,setAttempt]=React.useState(0),[loaded,setLoaded]=React.useState(false),[ready,setReady]=React.useState(false),[timedOut,setTimedOut]=React.useState(false);
 const frame=React.useRef<HTMLIFrameElement>(null);
 const sessionRef=React.useRef<ReturnType<typeof createBridgeSession>|null>(null);
 const timer=React.useRef<number|undefined>(undefined);
 const loadCount=React.useRef(0);
 const currentView=React.useRef({theme,visible,active});
 currentView.current={theme,visible,active};
 // Final render-time guard: never instantiate allow-scripts + allow-same-origin
 // for a same-origin, non-HTTPS or credential-bearing URL, even if called directly.
 const allowed=isIndependentEmbedURL(url,location.origin);
 const stop=React.useCallback(()=>{
  window.clearTimeout(timer.current);
  sessionRef.current?.dispose();sessionRef.current=null;
 },[]);
 const start=React.useCallback(()=>{
  stop();
  const session=createBridgeSession(url.origin,()=>frame.current?.contentWindow??null,()=>{
   const state=currentView.current,shown=state.visible&&!document.hidden;
   return {theme:state.theme,visible:shown,focused:shown&&state.active};
  });
  sessionRef.current=session;
  timer.current=window.setTimeout(()=>{
   if(sessionRef.current!==session||session.ready)return;
   stop();setReady(false);setTimedOut(true);
  },BRIDGE_TIMEOUT_MS);
 },[url.origin,stop]);
 React.useLayoutEffect(()=>{
  if(!allowed||timedOut)return;
  const onMessage=(event:MessageEvent)=>{
   if(sessionRef.current?.receive(event)){window.clearTimeout(timer.current);setReady(true)}
  };
  const onVisibility=()=>{sessionRef.current?.sync()};
  window.addEventListener('message',onMessage);document.addEventListener('visibilitychange',onVisibility);
  start();
  return ()=>{stop();window.removeEventListener('message',onMessage);document.removeEventListener('visibilitychange',onVisibility)};
 },[allowed,attempt,timedOut,start,stop]);
 React.useEffect(()=>{sessionRef.current?.sync()},[theme,visible,active]);
 const retry=()=>{stop();loadCount.current=0;setReady(false);setLoaded(false);setTimedOut(false);setAttempt(a=>a+1)};
 const onLoad=()=>{
  // The initial APP_READY can arrive before load. Further navigations invalidate the old handshake.
  if(loadCount.current++>0){setReady(false);start()}
  setLoaded(true);
 };
 if(!allowed)return <div className="empty"><p>{t('Inline viewing is not approved.')}</p><button className="quiet" onClick={onExit}>{t('Return to preview')}</button></div>;
 if(timedOut)return <>{renderFallback(retry)}</>;
 return <div className="embed">
  <div className="embed-bar"><span role="status"><Icon name="globe" size={16}/>{t(ready?'Bridge connected':loaded?'Frame loaded · awaiting bridge':'Loading external app…')}</span>
   <button className="quiet small" onClick={retry}>{t('Retry')}</button>
   <button className="quiet small" onClick={onExit}>{t('Return to preview')}</button>
   <a className="quiet small" href={standalone} target="_blank" rel="noopener noreferrer">{t('Open standalone')} <Icon name="external" size={13}/></a>
  </div>
  <div className="embed-body">{!loaded&&<div className="embed-loading"><div className="spinner"/>{t('Connecting to {name}…',{name:t(name)})}</div>}
   <iframe key={attempt} ref={frame} src={url.href} title={name+' external demo'} sandbox={EMBED_SANDBOX} referrerPolicy="no-referrer" allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen 'none'" onLoad={onLoad}/>
  </div>
 </div>;
}
