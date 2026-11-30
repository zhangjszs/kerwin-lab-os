import {useLanguage} from '../core/i18n';
import React from 'react';
import {Icon} from '../design-system/Icon';
export function Calendar({today,onClose}:{today:Date;onClose:()=>void}){
 const {t,language}=useLanguage();
 const [month,setMonth]=React.useState(()=>new Date(today.getFullYear(),today.getMonth(),1));
 const start=(month.getDay()+6)%7,days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 const isCurrent=month.getFullYear()===today.getFullYear()&&month.getMonth()===today.getMonth();
 const go=(delta:number)=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+delta,1));
 return <><button className="quick-settings-dismiss" aria-label={t("Dismiss calendar")} tabIndex={-1} onClick={onClose}/><section className="calendar-popover" aria-label={t("Calendar")}>
 <p className="calendar-today">{new Intl.DateTimeFormat(language==='en'?'en-US':'zh-CN',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(today)}</p>
 <div className="calendar-heading"><button className="icon-button" aria-label={t("Previous month")} onClick={()=>go(-1)}>‹</button><strong>{new Intl.DateTimeFormat(language==='en'?'en-US':'zh-CN',{month:'long',year:'numeric'}).format(month)}</strong><button className="icon-button" aria-label={t("Next month")} onClick={()=>go(1)}>›</button></div>
 <div className="calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><span className="muted" key={day}>{t(day)}</span>)}{Array.from({length:start},(_,i)=><span key={'blank'+i}/>)}{Array.from({length:days},(_,i)=><span key={i} aria-current={isCurrent&&i+1===today.getDate()?'date':undefined} className={isCurrent&&i+1===today.getDate()?'today':''}>{i+1}</span>)}</div>
 <button className="quiet small" onClick={()=>setMonth(new Date(today.getFullYear(),today.getMonth(),1))}><Icon name="clock"/> {t("Today")}</button>
 </section></>
}
