import React from 'react';
import type {IconName} from '../core/contracts';
import sunYaru from './yaru/sun-symbolic.svg';
import moonYaru from './yaru/moon-symbolic.svg';
import chevronYaru from './yaru/chevron-symbolic.svg';
import gridYaru from './yaru/grid-symbolic.svg';
import searchYaru from './yaru/search-symbolic.svg';
import folderYaru from './yaru/folder-symbolic.svg';
import infoYaru from './yaru/info-symbolic.svg';
const official:Partial<Record<IconName,string>>={sun:sunYaru,moon:moonYaru,chevron:chevronYaru,grid:gridYaru,search:searchYaru,folder:folderYaru,info:infoYaru};

// Official Yaru symbolic assets; local fallback drawings for unmapped controls.
const paths:Record<IconName,string>={
  grid:'M2 2h5v5H2z M9 2h5v5H9z M2 9h5v5H2z M9 9h5v5H9z',
  folder:'M1.5 4V2.5h5l2 2h6v9h-13z',
  flask:'M6 1.5h4M6.5 2v5l-4 6.2q-.6 1.3 1 1.3h9q1.6 0 1-1.3l-4-6.2V2M5 10h6',
  note:'M3 1.5h7l3 3V14.5H3zM10 2v3h3M5.5 7.5h5M5.5 10h5M5.5 12h3',
  terminal:'M1.5 3h13v10h-13zM4 6l2 2-2 2M8 10h3',
  settings:'M6 2h4l.5 2 1.5.8 2-.6 1 2-1.5 1.4v1l1.5 1.4-1 2-2-.6-1.5.8-.5 2H6l-.5-2-1.5-.8-2 .6-1-2 1.5-1.4v-1L1 6.2l1-2 2 .6L5.5 4zM10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  external:'M9 2h5v5M14 2L7 9M6 3H2v11h11v-4',
  search:'M7 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10M11 11l3 3',
  chevron:'M6 3.5l4.5 4.5L6 12.5',
  minus:'M3 8h10',
  square:'M3 3h10v10H3z',
  restore:'M6 2h8v8M2 6h8v8H2z',
  close:'M4 4l8 8M12 4l-8 8',
  code:'M5 4 1 8l4 4M11 4l4 4-4 4M9.5 2.5l-3 11',
  layers:'M8 2l6 3.5L8 9 2 5.5zM2 8.5 8 12l6-3.5M2 11.5 8 15l6-3.5',
  github:'M5 14C1 12.5 1 7 3.5 4.5L3 2l3 1 2-.5 2 .5 3-1-.5 2.5C15 7 15 12.5 11 14M6 14v-3M10 14v-3M6 11C3 10 3.5 6 5 6M10 11c3-1 2.5-5 1-5',
  sun:'M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13',
  moon:'M13.8 10A6.3 6.3 0 0 1 6 2.2 6.3 6.3 0 1 0 13.8 10Z',
  info:'M14 8A6 6 0 1 1 2 8a6 6 0 1 1 12 0M8 7v4M8 4.5v.3',
  arrow:'M2 8h11M9 4l4 4-4 4',
  globe:'M14 8A6 6 0 1 1 2 8a6 6 0 1 1 12 0M2 8h12M8 2c-3 3-3 9 0 12M8 2c3 3 3 9 0 12',
  clock:'M14 8A6 6 0 1 1 2 8a6 6 0 1 1 12 0M8 4v4l3 1.5',
  check:'M3 8l3 3 7-7',
  maximize:'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4',
  robotics:'M3 10l2-5h6l2 5v3H3zM5 13v1M11 13v1M3 10h10M6 8h4',
  guidance:'M2 3h12v10H2zM2 6h12M5 9h3M5 11h6',
  analytics:'M2 14h12M4 12V8M8 12V4M12 12V6',
  graph:'M8 8L3 3M8 8l5-5M8 8l5 5M8 8l-5 5M7 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  mission:'M2 2h12v12H2zM3 10l3-4 3 3 3-5',
  journey:'M4 2v12M4 4h9M4 8h7M4 12h9',
  files:'M1.5 4V2.5h5l2 2h6v9h-13zM4 7h8M4 10h8',
  assistant:'M2 2h12v9H7l-4 3v-3H2zM5 6h6M5 8h4',
  playground:'M2 13V2M2 13H14M4 10h3V5h3v3l4-5',
  huatlab:'M1.5 2.5h13v9h-13zM5 14h6m-3-2.5V14m-4-9h8v4h-8z',
  perception:'M8 3v2M3 8h2M11 8h2M8 11v2M8 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4M8 1a7 7 0 1 0 0 14 7 7 0 1 0 0-14',
  engineeringlab:'M1.5 2h13v12h-13zM7 2v12M1.5 7H7M9 11v-3m3 3V5',
  contacts:'M8 2a3 3 0 1 1 0 6 3 3 0 1 1 0-6M2 14v-2q0-3 6-3t6 3v2z',
  calculator:'M3 1h10v14H3zM5 4h6M5 7h1M10 7h1M5 10h1M10 10h1M5 13h1M10 13h1',
  texteditor:'M3 1h7l3 3v11H3zM10 1v3h3M5 7h6M5 10h6M5 13h4',
  systemmonitor:'M1 13V3h14v10H1zM2 9h3l2-4 2 6 2-3h3',
  clocks:'M8 1a7 7 0 1 0 0 14 7 7 0 1 0 0-14M8 4v4l3 2',
  imageviewer:'M2 2h12v12H2zM3 11l4-4 3 3 2-2 2 3M11 5h.1',
  documentviewer:'M3 1h7l3 3v11H3zM10 1v3h3M5 8h6M5 11h6',
  softwarecenter:'M2 5h12l-1 10H3zM5 5V3a3 3 0 0 1 6 0v2',
  notifications:'M3 11h10l-2-3V5a3 3 0 0 0-6 0v3zM6 13a2 2 0 0 0 4 0',
  engineeringcalc:'M4 2H2v12h2M12 2h2v12h-2M6 5h1M10 5h1M6 10h1M10 10h1',
  codeeditor:'M5 3 1 8l4 5M11 3l4 5-4 5M9 2l-2 12'
};
export function Icon({name,size=16}:{name:IconName;size?:number}){
  const asset=official[name];
  if(asset)return <svg data-symbolic-icon={name} data-yaru-symbolic="true" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false" style={{maskImage:'url("'+asset+'")',maskSize:'contain',maskRepeat:'no-repeat',maskPosition:'center'}}><rect width="16" height="16" fill="currentColor"/></svg>;
  return <svg data-symbolic-icon={name} width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]}/></svg>;
}
