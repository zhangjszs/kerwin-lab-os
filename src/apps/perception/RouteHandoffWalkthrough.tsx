import React,{useId,useState} from 'react';
import {useLanguage} from '../../core/i18n';
import {LessonTransport,useLessonReplay} from './lesson-replay';
import {handoffAt,handoffSteps,type Scenario} from './route-handoff-lesson';

const scenarios=[['replace','Replace route mid-check'],['stable','Keep the same route'],['revoke','Revoke eligibility']] as const;
const events=['Planner has V17','Validation starts on V17','State may change','V17 validation returns','Attempt handoff'] as const;
const reasons={
 pending:'Waiting for handoff',pass:'Allowed in this simulation',mismatch:'Blocked: different route version',
 revoked:'Blocked: eligibility revoked',unvalidated:'Blocked: no validation',failed:'Blocked: validation failed',
} as const;

export default function RouteHandoffWalkthrough({visible,headingId}:{visible:boolean;headingId?:string}){
 const {t}=useLanguage(), id=useId();
 const [scenario,setScenario]=useState<Scenario>('replace');
 const replay=useLessonReplay(visible);
 const step=Math.min(4,Math.floor(replay.position*4));
 const state=handoffAt(scenario,step);
 return <section className="cloud-lesson handoff-lesson" aria-labelledby={headingId??id}>
  <header><p className="cloud-eyebrow">ROS 1 / 04 · F001</p>
   <h2 id={headingId??id} tabIndex={-1}>{t('Route handoff: did we check the route we are sending?')}</h2>
   <p>{t('A synthetic timing example. V17 is the offset route from the previous step; V18 is a replacement. No real control command is sent.')}</p>
  </header>
  <div className="cloud-toggle" role="group" aria-label={t('Handoff scenarios')}>
   {scenarios.map(([key,label])=><button key={key} type="button" aria-pressed={scenario===key} onClick={()=>{setScenario(key);replay.seek(0)}}>{t(label)}</button>)}
  </div>
  <LessonTransport replay={replay} anchors={handoffSteps}/>
  <ol className="handoff-timeline">
   {events.map((name,i)=><li key={name} aria-current={step===i?'step':undefined} data-done={step>i}><b>{String(i+1).padStart(2,'0')}</b> {t(name)}</li>)}
  </ol>
  <div className="handoff-readout" aria-live="polite">
   <dl>
    <div><dt>{t('Current route')}</dt><dd data-handoff-route={state.route}>{state.route}</dd></div>
    <div><dt>{t('Validation record')}</dt><dd data-handoff-proof={state.proof?.version??''}>{state.proof?.passed?'V17 · PASS':'—'}</dd></div>
   </dl>
   <div className="handoff-outcomes">
    <div><h3>{t('Boolean only')}</h3><strong data-handoff-boolean={state.booleanOnly}>{t(state.booleanOnly==='pending'?'Waiting for handoff':state.booleanOnly==='pass'&&state.guarded!=='pass'?'Incorrectly allowed':state.booleanOnly==='pass'?'Allowed in this simulation':'Blocked: validation failed')}</strong></div>
    <div><h3>{t('Version and eligibility check')}</h3><strong data-handoff-guarded={state.guarded}>{t(reasons[state.guarded])}</strong></div>
   </div>
  </div>
  <a href="https://zhangjszs.github.io/blog/ros1-performance-04-validation/">{t('Read the measurement notes')}</a>
 </section>;
}
