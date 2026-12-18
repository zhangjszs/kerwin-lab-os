import {candidates,center} from './point-cloud-lesson';

export const defaultClearanceThreshold=.55;
export type XY=readonly [number,number];
export const coneCenters:readonly XY[]=candidates.map(group=>{
 const [x,y]=center(group);return [x,y];
});
export const paths:readonly (readonly XY[])[]=[
 [[0,.8],[0,3.4],[0,4.7],[0,6],[0,8.7]],
 [[0,.8],[-.58,3.4],[-.58,4.7],[0,6],[0,8.7]],
];
export function nearestPoint(point:XY,start:XY,end:XY){
 const dx=end[0]-start[0],dy=end[1]-start[1],size=dx*dx+dy*dy;
 const fraction=size===0?0:Math.max(0,Math.min(1,((point[0]-start[0])*dx+(point[1]-start[1])*dy)/size));
 const foot:XY=[start[0]+fraction*dx,start[1]+fraction*dy];
 return {foot,distance:Math.hypot(point[0]-foot[0],point[1]-foot[1])};
}
export type ClearanceSample={cone:number;foot:XY;distance:number};
export function closestOnSegment(centers:readonly XY[],start:XY,end:XY){
 let closest:ClearanceSample|null=null;
 centers.forEach((point,cone)=>{
  const found=nearestPoint(point,start,end);
  if(!closest||found.distance<closest.distance)closest={cone,...found};
 });
 return closest as ClearanceSample|null;
}
// Move an explicit synthetic obstacle, not its source point-cloud returns.
export function shiftTeachingCone(centers:readonly XY[],[dx,dy]:XY):readonly XY[]{
 return centers.map(([x,y],i):XY=>i===0?
  [x+(Number.isFinite(dx)?dx:0),y+(Number.isFinite(dy)?dy:0)]:[x,y]);
}

export function previewClearance(centers:readonly XY[],threshold:number){
 const checks=paths.map(path=>path.slice(1).map((end,i)=>closestOnSegment(centers,path[i],end)));
 const nearest=checks.map(segments=>segments.reduce<ClearanceSample|null>((best,sample)=>
  sample&&(!best||sample.distance<best.distance)?sample:best,null));
 const minima=nearest.map(sample=>sample?.distance??Infinity);
 // No candidate geometry is an unknown lane rather than a proven empty path.
 const passes=nearest.map(sample=>sample!==null&&sample.distance>=threshold);
 return {paths,checks,nearest,minima,passes};
}

export const checks=previewClearance(coneCenters,defaultClearanceThreshold).checks.map(segments=>segments.map(sample=>sample!));
