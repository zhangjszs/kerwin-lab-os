import {useLanguage,translate} from '../core/i18n';
import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext,WallpaperChoice} from '../core/contracts';
import {Icon} from '../design-system/Icon';
const choices:readonly {id:WallpaperChoice;name:string}[]=[{id:'resolute',name:'Resolute'},{id:'aubergine',name:'Aubergine'},{id:'dune',name:'Dune'}];
export default function Settings({theme,setTheme,wallpaper,setWallpaper,rememberLayout,setRememberLayout}:AppContext){
 const {t,language,setLanguage}=useLanguage();
 return <div className="settings">
  <span className="eyebrow">{t("Preferences")}</span><h2>{t("Appearance")}</h2><p className="muted">{t("Your appearance preferences are saved on this browser.")}</p>
  <div className="theme-options">{(['light','dark'] as const).map(t=><button key={t} aria-pressed={theme===t} aria-label={translate(language,t==='dark'?'Dark':'Light')} className={'theme-option '+t+(theme===t?' chosen':'')} onClick={()=>setTheme(t)}><span className="theme-preview"><span/><span/><span/></span><span><Icon name={t==='dark'?'moon':'sun'} size={18}/> {translate(language,t==='dark'?'Yaru Dark':'Yaru Light')} {theme===t&&<Icon name="check" size={15}/>}</span></button>)}</div>
  <h3>{t("Wallpaper")}</h3><div className="wallpaper-options">{choices.map(c=><button key={c.id} aria-label={'Wallpaper '+c.name} aria-pressed={wallpaper===c.id} className={'wallpaper-option '+(wallpaper===c.id?'chosen':'')} onClick={()=>setWallpaper(c.id)}><span className="wallpaper-preview" data-wallpaper={c.id}/><span>{c.name}</span></button>)}</div>
  <h3>{t("Desktop session")}</h3><label className="settings-toggle"><span><strong>{t("Remember window layout")}</strong><small>{t("Restore desktop windows on this browser. Mobile does not overwrite desktop geometry. App content is not saved.")}</small></span><input type="checkbox" aria-label={t("Remember window layout")} checked={rememberLayout} onChange={e=>setRememberLayout(e.target.checked)}/></label>
  <h3>{t("Language")}</h3><div className="entry-actions"><button className={language==='en'?'primary':'quiet'} aria-pressed={language==='en'} onClick={()=>setLanguage('en')}>English</button><button className={language==='zh-CN'?'primary':'quiet'} aria-pressed={language==='zh-CN'} onClick={()=>setLanguage('zh-CN')}>简体中文</button></div><div className="settings-info"><Icon name="info"/><div><strong>Kerwin Lab OS {APP_VERSION}</strong><p>{t("Ubuntu-inspired personal workspace. Turn layout memory off to forget the saved session.")}</p></div></div>
 </div>
}
