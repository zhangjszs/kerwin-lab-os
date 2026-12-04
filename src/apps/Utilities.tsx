import React from 'react';
import {useLanguage} from '../core/i18n';
import {calculate,formatCalculatorResult} from '../core/calculator';
import {profile,contactLinks} from '../registry/profile';
import {Icon} from '../design-system/Icon';
import './utilities.css';

export function Contacts(){
 const {t}=useLanguage();
 return <div className="utility-app contacts-app">
  <header className="utility-profile"><span className="utility-avatar" aria-hidden="true">K</span><div><h2>{profile.name}</h2><p className="muted">{t('Contact & links')}</p></div></header>
  <p className="muted">{t('Public contact details from my existing personal homepage.')}</p>
  <div className="utility-links">{contactLinks.map(link=><a key={link.href} href={link.href} target={link.href.startsWith('https:')?'_blank':undefined} rel="noopener noreferrer"><Icon name={link.icon} size={20}/><span><strong>{t(link.label)}</strong><small>{link.value}</small></span><Icon name="external" size={14}/></a>)}</div>
 </div>;
}

const keys=['(',')','⌫','C','7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'] as const;
export function Calculator(){
 const {t}=useLanguage();
 const [expression,setExpression]=React.useState(''),[result,setResult]=React.useState<number|null>(null),[failed,setFailed]=React.useState(false);
 const change=(value:string)=>{setExpression(value.slice(0,256));setFailed(false);setResult(null)};
 const solve=()=>{try{setResult(calculate(expression));setFailed(false)}catch{setResult(null);setFailed(true)}};
 function press(key:typeof keys[number]){
  if(key==='=')solve();else if(key==='C')change('');else if(key==='⌫')change(expression.slice(0,-1));else change((result!==null&&'+-*/'.includes(key)?String(result):result!==null?'':expression)+key);
 }
 return <form className="utility-app calculator-app" onSubmit={event=>{event.preventDefault();solve()}}>
  <h2>{t('Calculator')}</h2>
  <label className="utility-field">{t('Expression')}<input className="calculator-display" value={expression} maxLength={256} onChange={event=>change(event.target.value)} autoComplete="off" spellCheck={false}/></label>
  <div className="calculator-result" role="status">{failed?t('Invalid expression'):result===null?'—':formatCalculatorResult(result)}</div>
  <div className="calculator-keys">{keys.map(key=><button type="button" className={key==='='?'primary':'quiet'} key={key} aria-label={key==='='?t('Calculate'):key==='C'?t('Clear'):key==='⌫'?t('Backspace'):undefined} onClick={()=>press(key)}>{key==='*'?'×':key==='/'?'÷':key}</button>)}</div>
 </form>;
}

const DRAFT_KEY='lab-os-text-draft-v1',MAX_TEXT=100000;
function readDraft(){try{return (localStorage.getItem(DRAFT_KEY)??'').slice(0,MAX_TEXT)}catch{return ''}}
export function TextEditor(){
 const {t}=useLanguage();
 const [value,setValue]=React.useState(readDraft),[status,setStatus]=React.useState<'saved'|'failed'|'idle'>('idle');
 function save(){try{localStorage.setItem(DRAFT_KEY,value);setStatus('saved')}catch{setStatus('failed')}}
 function download(){
  const url=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='lab-note.txt';
  document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="utility-app text-editor">
  <h2>{t('Text Editor')}</h2><p className="muted">{t('Save drafts locally. Closing without saving discards changes.')}</p>
  <div className="utility-actions"><button className="primary" onClick={save}>{t('Save draft')}</button><button className="quiet" onClick={download}>{t('Download text')}</button></div>
  <label className="utility-field editor-field">{t('Draft text')}<textarea value={value} maxLength={MAX_TEXT} onChange={event=>{setValue(event.target.value);setStatus('idle')}} spellCheck={false}/></label>
  <footer className="utility-editor-footer"><span role="status">{status==='saved'?t('Draft saved in this browser.'):status==='failed'?t('Draft could not be saved.'):''}</span><small>{value.length.toLocaleString()} / {MAX_TEXT.toLocaleString()}</small></footer>
 </div>;
}
