import React from 'react';
import zh from './zh-CN.json';
export type Language='en'|'zh-CN';
export const translations:Readonly<Record<string,string>>=zh;
export function translate(language:Language,text:string):string{return language==='zh-CN'?(translations[text]??text):text}
export function readLanguage():Language{
 try{const saved=localStorage.getItem('lab-os-language');if(saved==='en'||saved==='zh-CN')return saved}catch{}
 return typeof navigator!=='undefined'&&navigator.language.toLowerCase().startsWith('zh')?'zh-CN':'en';
}
export function saveLanguage(language:Language){try{localStorage.setItem('lab-os-language',language)}catch{}}
export const LanguageContext=React.createContext<{language:Language;setLanguage:(language:Language)=>void}>({language:'en',setLanguage:()=>{}});
export function useLanguage(){const value=React.useContext(LanguageContext);return {...value,t:(text:string)=>translate(value.language,text)}}
