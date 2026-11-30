import React from 'react';
import type {BootStyle} from '../core/boot';
import {useLanguage} from '../core/i18n';
import './boot.css';
export function BootScreen({style,desktopReady,languagePending,appPending,onSkip}:{style:BootStyle;desktopReady:boolean;languagePending:boolean;appPending:boolean;onSkip:()=>void}){
 const {t}=useLanguage();
 const dialog=React.useRef<HTMLDialogElement>(null);
 React.useLayoutEffect(()=>{const element=dialog.current;if(element&&!element.open)element.showModal();return ()=>{if(element?.open)element.close()}},[]);
 const steps=[!desktopReady&&t('Initializing desktop'),languagePending&&t('Resolving language'),appPending&&t('Loading initial application')].filter(Boolean);
 return <dialog ref={dialog} className={'boot-screen '+style} aria-label={t('Starting workspace…')} onCancel={e=>{e.preventDefault();onSkip()}}>
  <div className="boot-inner">
   <div className="boot-brand"><span className="boot-mark" aria-hidden="true">K</span><strong>Kerwin Lab OS</strong></div>
   <div className="boot-progress" role="status"><span className="boot-spinner" aria-hidden="true"/><span>{t('Starting workspace…')}</span></div>
   {style==='verbose'&&<ul className="boot-log" aria-live="polite">{steps.map(step=><li key={String(step)}>{step}</li>)}</ul>}
   <button type="button" className="boot-skip" onClick={onSkip}>{t('Skip startup')}</button>
  </div>
 </dialog>
}
