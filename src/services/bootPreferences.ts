import {decodeBootPreferences, type BootPreferences} from '../core/boot';
const preferencesKey='lab-os-boot-preferences',seenKey='lab-os-boot-seen';
export function readBootPreferences():BootPreferences{
 try{return decodeBootPreferences(localStorage.getItem(preferencesKey))}catch{return decodeBootPreferences(null)}
}
export function hasSeenBoot():boolean{try{return localStorage.getItem(seenKey)==='true'}catch{return false}}
export function markBootSeen(){try{localStorage.setItem(seenKey,'true')}catch{}}
export function saveBootPreferences(preferences:BootPreferences){
 try{localStorage.setItem(preferencesKey,JSON.stringify(preferences));localStorage.removeItem(seenKey)}catch{}
}
