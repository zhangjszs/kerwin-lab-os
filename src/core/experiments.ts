// Small deterministic educational models, not field or vehicle benchmarks.
export type GridPoint={x:number;y:number};
export type GridScenario={width:number;height:number;start:GridPoint;goal:GridPoint;blocked:readonly GridPoint[]};
export type PathResult={path:GridPoint[];visited:GridPoint[];cost:number|null};
const key=(p:GridPoint)=>p.y+':'+p.x;
const dist=(a:GridPoint,b:GridPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function planGrid(s:GridScenario,heuristic=true):PathResult{
 const {width,height,start,goal,blocked}=s;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>40||height>40)throw Error('Invalid grid size');
 const valid=(p:GridPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<width&&p.y>=0&&p.y<height;
 if(!valid(start)||!valid(goal)||blocked.some(p=>!valid(p)))throw Error('Invalid grid coordinate');
 const obstacles=new Set(blocked.map(key));
 if(obstacles.has(key(start))||obstacles.has(key(goal)))throw Error('Blocked endpoint');
 const open=new Map<string,{p:GridPoint;g:number;f:number}>([[key(start),{p:start,g:0,f:heuristic?dist(start,goal):0}]]);
 const best=new Map<string,number>([[key(start),0]]),parent=new Map<string,GridPoint>(),visited:GridPoint[]=[];
 while(open.size){
  // With a consistent Manhattan heuristic, prefer larger g (smaller h) on equal f.
  // Uniform-cost search retains its ascending cost order; coordinates break remaining ties.
  const next=[...open.values()].sort((a,b)=>a.f-b.f||(heuristic?b.g-a.g:a.g-b.g)||a.p.y-b.p.y||a.p.x-b.p.x)[0],id=key(next.p);
  open.delete(id);visited.push(next.p);
  if(id===key(goal)){const path=[next.p];while(key(path[0])!==key(start))path.unshift(parent.get(key(path[0]))!);return {path,visited,cost:next.g}}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const p={x:next.p.x+dx,y:next.p.y+dy},k=key(p),g=next.g+1;
   if(!valid(p)||obstacles.has(k)||g>=(best.get(k)??Infinity))continue;
   best.set(k,g);parent.set(k,next.p);open.set(k,{p,g,f:g+(heuristic?dist(p,goal):0)});
  }
 }
 return {path:[],visited,cost:null};
}
export const gridScenarios:Readonly<Record<'corridor'|'open'|'blocked',GridScenario>>={
 corridor:{width:12,height:9,start:{x:1,y:4},goal:{x:10,y:4},blocked:Array.from({length:8},(_,i)=>({x:5,y:i<6?i:i+1}))},
 open:{width:12,height:9,start:{x:1,y:4},goal:{x:10,y:4},blocked:[]},
 blocked:{width:12,height:9,start:{x:1,y:4},goal:{x:10,y:4},blocked:Array.from({length:9},(_,y)=>({x:5,y}))}
};
export type PIDParams={kp:number;ki:number;kd:number;target:number};
export type PIDSample={t:number;y:number;u:number;error:number};
export type PIDResult={samples:PIDSample[];mae:number;overshoot:number;finalError:number};
export const defaultPID:PIDParams={kp:2,ki:1,kd:.2,target:1};
export const PID_DT=.02,PID_STEPS=500;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
// Dimensionless first-order plant dy/dt = -y + u, fixed-step explicit Euler.
// Saturated actuator and conditional integration prevent integral windup.
export function simulatePID(p:PIDParams):PIDResult{
 if(![p.kp,p.ki,p.kd,p.target].every(Number.isFinite)||p.kp<0||p.kp>8||p.ki<0||p.ki>4||p.kd<0||p.kd>1||p.target<=0||p.target>2)throw Error('Invalid PID parameters');
 let y=0,integral=0,previous=p.target,sum=0,peak=0;
 const samples:PIDSample[]=[{t:0,y:0,u:0,error:p.target}];
 for(let i=1;i<=PID_STEPS;i++){
  const error=p.target-y,derivative=(error-previous)/PID_DT,proposed=integral+error*PID_DT;
  const raw=p.kp*error+p.ki*proposed+p.kd*derivative;
  if((raw>=-4&&raw<=4)||(raw>4&&error<0)||(raw<-4&&error>0))integral=proposed;
  const u=clamp(p.kp*error+p.ki*integral+p.kd*derivative,-4,4);
  y+=PID_DT*(-y+u);previous=error;peak=Math.max(peak,y);sum+=Math.abs(p.target-y);
  samples.push({t:i*PID_DT,y,u,error:p.target-y});
 }
 return {samples,mae:sum/PID_STEPS,overshoot:Math.max(0,(peak-p.target)/p.target*100),finalError:p.target-y};
}
