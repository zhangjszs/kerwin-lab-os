import {useLanguage} from '../core/i18n';
import React from 'react';
import {Icon} from '../design-system/Icon';
import type {IconName} from '../core/contracts';
export interface MenuItem{label:string;icon?:IconName;action:()=>void;disabled?:boolean}
export function DesktopMenu({x,y,items,onClose}:{x:number;y:number;items:MenuItem[];onClose:()=>void}){
 const {t,language}=useLanguage();
 const ref=React.useRef<HTMLDivElement>(null);
 const [position,setPosition]=React.useState({left:x,top:y});
 React.useLayoutEffect(()=>{const b=ref.current?.getBoundingClientRect();if(b)setPosition({left:Math.max(6,Math.min(x,window.innerWidth-b.width-6)),top:Math.max(34,Math.min(y,window.innerHeight-b.height-6))});ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()},[x,y]);
 return <><button className="desktop-menu-dismiss" tabIndex={-1} aria-label={t("Dismiss menu")} onClick={onClose}/><div ref={ref} className="desktop-menu" role="menu" aria-label={t("Desktop actions")} style={position} onKeyDown={e=>{
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const buttons=Array.from(ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));if(!buttons.length)return;const i=buttons.indexOf(document.activeElement as HTMLButtonElement);buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
 }}>{items.map(item=><button key={item.label} role="menuitem" disabled={item.disabled} onClick={()=>{onClose();item.action()}}>{item.icon&&<Icon name={item.icon}/>}<span>{t(item.label).replace(/^Move to workspace (\d+)$/,(_,n)=>language==='zh-CN'?'移动到工作区 '+n:'Move to workspace '+n)}</span></button>)}</div></>
}
