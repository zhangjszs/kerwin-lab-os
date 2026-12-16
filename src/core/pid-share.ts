import type {PIDParams,PIDResult} from './experiments';

export const PID_PRESET_PARAM='pid';
export const PID_PRESET_VERSION='v1';
export const pidControls={
 kp:{min:0,max:8,step:.1},
 ki:{min:0,max:4,step:.1},
 kd:{min:0,max:1,step:.05},
 target:{min:.1,max:2,step:.1},
} satisfies Record<keyof PIDParams,{min:number;max:number;step:number}>;
export const pidKeys=Object.keys(pidControls) as (keyof PIDParams)[];

// Integer hundredths travel losslessly between the range inputs, URL and export.
export function encodePIDPreset(params:PIDParams):string{
 return [PID_PRESET_VERSION,...pidKeys.map(key=>Math.round(params[key]*100))].join('.');
}

export function readPIDPreset(query:URLSearchParams):PIDParams|null{
 if(query.getAll('open').length!==1||query.get('open')!=='playground'||query.getAll('experiment').length!==1||query.get('experiment')!=='pid')return null;
 const fields=query.getAll(PID_PRESET_PARAM);
 const [version,...parts]=fields.length===1?fields[0].split('.'):[];
 if(version!==PID_PRESET_VERSION||parts.length!==pidKeys.length)return null;
 const values=parts.map(Number);
 if(parts.some((part,index)=>String(values[index])!==part))return null;
 const result={} as PIDParams;
 for(const [index,key] of pidKeys.entries()){
  const ticks=values[index],{min,max,step}=pidControls[key];
  const start=Math.round(min*100);
  if(!Number.isInteger(ticks)||ticks<start||ticks>Math.round(max*100)||(ticks-start)%Math.round(step*100)!==0)return null;
  result[key]=ticks/100;
 }
 return result;
}

export function pidResultCSV(params:PIDParams,result:PIDResult):string{
 const config=pidKeys.map(key=>params[key].toFixed(2));
 const rows=result.samples.map(({t,y,u,error})=>[PID_PRESET_VERSION,...config,t.toFixed(2),y,u,error].join(','));
 return ['model_version,kp,ki,kd,setpoint,time_s,response,control,error',...rows,''].join('\r\n');
}
