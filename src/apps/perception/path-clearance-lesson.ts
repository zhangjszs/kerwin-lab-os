import {candidates,center} from './point-cloud-lesson';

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
export function closestOnSegment(centers:readonly XY[],start:XY,end:XY){
 let closest:{cone:number;foot:XY;distance:number}|null=null;
 centers.forEach((point,cone)=>{
  const found=nearestPoint(point,start,end);
  if(!closest||found.distance<closest.distance)closest={cone,...found};
 });
 return closest as {cone:number;foot:XY;distance:number}|null;
}
export const checks=paths.map(path=>path.slice(1).map((end,i)=>closestOnSegment(coneCenters,path[i],end)!));
