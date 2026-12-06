import {useLanguage} from '../core/i18n';
import React from 'react';
import type {ProjectDefinition} from '../core/contracts';
const assets=import.meta.glob('../assets/projects/*.{png,jpg,jpeg,webp}',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export function ProjectEvidence({project}:{project:ProjectDefinition}){
 const {t}=useLanguage();
 const media=project.media,src=media&&assets['../assets/projects/'+media.file];
 const [failed,setFailed]=React.useState(false);
 if(!media||!src||failed)return null;
 return <figure className="preview-cover"><img src={src} width={media.width} height={media.height} alt={t(media.alt)} onError={()=>setFailed(true)}/><figcaption>{t(media.kind==='diagram'?'Project diagram':media.captureText?'Public website screenshot · captured during release build':'Project screenshot')} · <a href={media.source} target="_blank" rel="noopener noreferrer">{t("Source")}</a></figcaption></figure>;
}
export function hasBundledMedia(project:ProjectDefinition){return !!project.media&&!!assets['../assets/projects/'+project.media.file]}
