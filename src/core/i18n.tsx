import React from 'react';
export const languages=[
 {id:'en',name:'English',short:'EN'},
 {id:'zh-CN',name:'简体中文',short:'简'},
 {id:'zh-TW',name:'繁體中文',short:'繁'},
 {id:'ja',name:'日本語',short:'JA'},
 {id:'ko',name:'한국어',short:'KO'},
 {id:'de',name:'Deutsch',short:'DE'},
 {id:'fr',name:'Français',short:'FR'},
 {id:'es',name:'Español',short:'ES'},
 {id:'ru',name:'Русский',short:'RU'},
] as const;
export type Language=typeof languages[number]['id'];
export type LanguagePreference=Language|'system';
type Messages=Readonly<Record<string,string>>;
const loaders:Record<Exclude<Language,'en'>,()=>Promise<{default:Messages}>>={
 'zh-CN':()=>import('./zh-CN.json'), 'zh-TW':()=>import('./locales/zh-TW.json'),
 ja:()=>import('./locales/ja.json'),ko:()=>import('./locales/ko.json'),
 de:()=>import('./locales/de.json'),fr:()=>import('./locales/fr.json'),
 es:()=>import('./locales/es.json'),ru:()=>import('./locales/ru.json')
};
const messages:Partial<Record<Language,Messages>>={en:{}};
export function isLanguage(value:unknown):value is Language{return languages.some(l=>l.id===value)}
export function readLanguagePreference():LanguagePreference{
 try{const saved=localStorage.getItem('lab-os-language');if(saved==='system'||isLanguage(saved))return saved}catch{}
 return 'system';
}
export function resolveLanguage(preference:LanguagePreference,locales:readonly string[] = typeof navigator==='undefined'?[]:navigator.languages?.length?navigator.languages:[navigator.language]):Language{
 if(preference!=='system')return preference;
 for(const locale of locales){
  const tag=locale.toLowerCase();
  if(tag.startsWith('zh'))return /(^|[-_])(hant|tw|hk|mo)([-_]|$)/.test(tag)?'zh-TW':'zh-CN';
  const base=tag.split(/[-_]/)[0];if(isLanguage(base))return base;
 }
 return 'en';
}
export async function loadLanguage(language:Language):Promise<void>{
 if(language==='en'||messages[language])return;
 const module=await loaders[language]();messages[language]=module.default;
}
export function translate(language:Language,text:string,vars:Record<string,string|number>={}):string{
 return (messages[language]?.[text]??text).replace(/\{(\w+)\}/g,(match,key:string)=>Object.prototype.hasOwnProperty.call(vars,key)?String(vars[key]):match);
}
export function saveLanguage(preference:LanguagePreference){try{localStorage.setItem('lab-os-language',preference)}catch{}}
export const LanguageContext=React.createContext<{language:Language;preference:LanguagePreference;setLanguage:(preference:LanguagePreference)=>void;languageLoading:boolean;languageError:boolean}>({language:'en',preference:'system',setLanguage:()=>{},languageLoading:false,languageError:false});
export function useLanguage(){const value=React.useContext(LanguageContext);return {...value,t:(text:string,vars?:Record<string,string|number>)=>translate(value.language,text,vars)}}
