export function finite(value:number){if(!Number.isFinite(value))throw Error('Non-finite result');return value}
export function numbers(text:string,count:number):number[]{
 if(text.length>512)throw Error('Input too long');
 const parts=text.trim().split(/[\s,;]+/);
 if(parts.length!==count||parts.some(part=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(part)))throw Error('Invalid numeric input');
 return parts.map(part=>finite(Number(part)));
}
export const operations=['det','inverse','multiply','dot','cross','norm','length','speed','angle','mass'] as const;
export type Operation=typeof operations[number];
export const unitGroups={length:{m:1,cm:.01,mm:.001,km:1000},speed:{'m/s':1,'km/h':1/3.6},angle:{rad:1,deg:Math.PI/180},mass:{kg:1,g:.001}} as const;
export function engineering(operation:Operation,left:string,right:string,from:string,to:string):number[]{
 if(operation==='length'||operation==='speed'||operation==='angle'||operation==='mass'){
  const units:Readonly<Record<string,number>>=unitGroups[operation];
  if(!Object.hasOwn(units,from)||!Object.hasOwn(units,to))throw Error('Unknown unit');
  return [finite(numbers(left,1)[0]*units[from]/units[to])];
 }
 if(operation==='det'||operation==='inverse'||operation==='multiply'){
  const [a,b,c,d]=numbers(left,4);
  if(operation==='multiply'){const [e,f,g,h]=numbers(right,4);return [a*e+b*g,a*f+b*h,c*e+d*g,c*f+d*h].map(finite)}
  const determinant=finite(a*d-b*c);
  if(operation==='det')return [determinant];
  if(determinant===0)throw Error('Singular matrix');
  return [d/determinant,-b/determinant,-c/determinant,a/determinant].map(finite);
 }
 const [a,b,c]=numbers(left,3);
 if(operation==='norm')return [finite(Math.hypot(a,b,c))];
 const [d,e,f]=numbers(right,3);
 if(operation==='dot')return [finite(a*d+b*e+c*f)];
 if(operation==='cross')return [b*f-c*e,c*d-a*f,a*e-b*d].map(finite);
 throw Error('Unknown operation');
}
export function elapsedMs(now:number,start:number|null,accumulated:number){return Math.max(0,accumulated+(start===null?0:Math.max(0,now-start)))}
export function countdownMs(now:number,deadline:number|null,remaining:number){return Math.max(0,deadline===null?remaining:deadline-now)}
export function clockText(milliseconds:number){const seconds=Math.floor(Math.max(0,milliseconds)/1000);return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')}
export function timerDuration(text:string){const seconds=numbers(text,1)[0];if(!Number.isInteger(seconds)||seconds<1||seconds>86400)throw Error('Invalid timer');return seconds*1000}
