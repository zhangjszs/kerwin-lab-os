export type BootStyle = 'plymouth' | 'verbose';
export interface BootPreferences { enabled:boolean; style:BootStyle; }
export function decodeBootPreferences(raw:string|null):BootPreferences{
 try{const value=JSON.parse(raw??'null');return {enabled:value?.enabled!==false,style:value?.style==='verbose'?'verbose':'plymouth'}}catch{return {enabled:true,style:'plymouth'}}
}
export function shouldShowBoot(preferences:BootPreferences,seen:boolean,reducedMotion:boolean):boolean{
 return preferences.enabled&&!seen&&!reducedMotion;
}
