import {useLanguage} from '../core/i18n';
import React from 'react';
import type {ProjectDefinition} from '../core/contracts';
import {getProjectActions} from '../core/showcase';
import {Icon} from '../design-system/Icon';
export function ProjectLinks({project,compact=false,withIntroduction=false,onDemo}:{project:ProjectDefinition;compact?:boolean;withIntroduction?:boolean;onDemo?:()=>void}){
 const {t}=useLanguage();
 const actions=getProjectActions(project);
 if(withIntroduction&&project.reference)actions.splice(actions.length-1,0,{kind:'intro',label:'Read project introduction',href:project.reference});
 return <div className="project-links entry-actions" aria-label={t("Public project links")}>{onDemo&&<button type="button" className="primary" onClick={onDemo}>{t('Try the driving demo')} <Icon name="arrow" size={15}/></button>}{actions.map((action,i)=><a key={action.kind} data-project-action={action.kind} className={(i===0&&!onDemo?'primary':'quiet')+(compact?' small':'')} href={action.href} target="_blank" rel="noopener noreferrer">{t(action.label)} <Icon name={action.kind==='source'?'github':'external'} size={15}/></a>)}</div>;
}
