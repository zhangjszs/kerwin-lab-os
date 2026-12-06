import React from 'react';
import {useLanguage} from '../core/i18n';
import {HUAT_LABWORK_URL} from '../registry/profile';
import {AppIcon} from '../design-system/AppIcon';
import {Icon} from '../design-system/Icon';

export default function HuatLab(){
 const {t}=useLanguage();
 return <div className="workbench">
  <section className="work-section" aria-labelledby="huatlab-heading">
   <div className="section-title"><h1 id="huatlab-heading">{t('HUAT Labwork')}</h1><span className="muted tiny">{t('Win7 course archive')}</span></div>
   <AppIcon name="huatlab"/>
   <p>{t('Go back to my university lab to explore the coursework and experiments behind this workspace.')}</p>
   <div className="hero-actions">
    <a className="primary" href={HUAT_LABWORK_URL} target="_blank" rel="noopener noreferrer">{t('Enter the Win7 lab')} <Icon name="external" size={14}/></a>
    <a className="quiet" href={HUAT_LABWORK_URL+'projects/'} target="_blank" rel="noopener noreferrer">{t('Browse university projects')} <Icon name="external" size={14}/></a>
   </div>
  </section>
 </div>
}
