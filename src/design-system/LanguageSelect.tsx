import React from 'react';
import {languages,useLanguage,type LanguagePreference} from '../core/i18n';
export function LanguageSelect({compact=false}:{compact?:boolean}){
 const {t,preference,languageLoading,languageError,setLanguage}=useLanguage();
 return <div className={compact?'language-select compact':'language-select'}>
 <select aria-label={compact?'Language / 语言':t('Language')} title={t('Language')} value={preference} aria-busy={languageLoading} onChange={e=>setLanguage(e.target.value as LanguagePreference)}>
 <option value="system">{t('System default')}</option>
 {languages.map(l=><option key={l.id} value={l.id} lang={l.id}>{l.name}</option>)}
 </select>
 {languageError&&<span className="language-error" role="alert">{t('Language could not be loaded. Try again.')}</span>}
 </div>
}
