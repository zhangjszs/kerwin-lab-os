// Deterministic teaching fixture, not ROS sensor data or a port of the production filter.
export type Point = readonly [x: number, y: number, z: number];
export type Edge = readonly [number, number];
export const radius = 0.45;
export const minCandidatePoints = 3;
export const denseCandidatePoints = 16;
export type CloudOptions = { heightMin:number; heightMax:number; clusterRadius:number };
export const defaultCloudOptions:Readonly<CloudOptions>={heightMin:.10,heightMax:.60,clusterRadius:radius};

export const frame: readonly Point[] = [
 [-0.12, 4.0, 0.22], [0.24, 4.0, 0.22], [0.60, 4.0, 0.22],
 ...([[-2.1,2.6], [2.2,3.2], [-2,5.3], [2.1,6.2], [-1.6,7.5], [1.5,8.1]] as const).flatMap(([x,y]) =>
  Array.from({length:11},(_,i):Point=>[x+0.14*Math.cos(i*2.4),y+0.14*Math.sin(i*2.4),0.13+(i%4)*0.09])),
 ...Array.from({length:37},(_,i):Point=>[Math.sin(i*2.1)*2.48,0.8+i*0.22,0.02+(i%3)*0.015]),
 [-3.15,4,0.3],[3.2,6.9,0.4],[0.8,6.65,0.7],[-1.25,1.48,0.83],[0.8,5.75,1.19],
];

export function heightGate(points:readonly Point[], min=defaultCloudOptions.heightMin, max=defaultCloudOptions.heightMax):number[]{
 return points.flatMap(([, ,z],i)=>z>=min && z<=max?[i]:[]);
}

export const squaredDistance=(a:Point,b:Point)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;

type Node = {key:number; axis:0|1|2; low:Node|null; high:Node|null};
function kdTree(points:readonly Point[],indices:number[],depth=0):Node|null{
 if(!indices.length)return null;
 const axis=(depth%3) as Node['axis'];
 indices.sort((a,b)=>points[a][axis]-points[b][axis]||a-b);
 const mid=Math.floor(indices.length/2);
 return {key:indices[mid],axis,low:kdTree(points,indices.slice(0,mid),depth+1),high:kdTree(points,indices.slice(mid+1),depth+1)};
}

export function kdEdges(points:readonly Point[],r:number):Edge[]{
 if(!(r>0)||!Number.isFinite(r))return [];
 const tree=kdTree(points,points.map((_,i)=>i)),edges:Edge[]=[];
 points.forEach((p,i)=>{
  const visit=(node:Node|null)=>{
   if(!node)return;
   const q=points[node.key],delta=p[node.axis]-q[node.axis];
   if(node.key>i&&squaredDistance(p,q)<=r*r)edges.push([i,node.key]);
   if(delta<=r)visit(node.low);
   if(delta>=-r)visit(node.high);
  };
  visit(tree);
 });
 return edges;
}

export function gridEdges(points:readonly Point[],r:number):Edge[]{
 if(!(r>0)||!Number.isFinite(r))return [];
 const cells=points.map(p=>p.map(v=>Math.floor(v/r)));
 const bins=new Map<string,number[]>();
 cells.forEach((cell,i)=>{
  const key=cell.join(','), values=bins.get(key);
  if(values)values.push(i);else bins.set(key,[i]);
 });
 const edges:Edge[]=[];
 cells.forEach(([x,y,z],i)=>{
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
   for(const j of bins.get([x+a,y+b,z+c].join(','))??[]){
    if(j>i&&squaredDistance(points[i],points[j])<=r*r)edges.push([i,j]);
   }
  }
 });
 return edges;
}

export function floodClusters(size:number,edges:readonly Edge[]):number[][]{
 const near=Array.from({length:size},()=>[] as number[]);
 for(const [a,b] of edges){near[a].push(b);near[b].push(a)}
 const seen=new Set<number>(),groups:number[][]=[];
 near.forEach((_,i)=>{
  if(seen.has(i))return;
  const group=[i];seen.add(i);
  for(let k=0;k<group.length;k++)for(const j of near[group[k]]){
   if(!seen.has(j)){seen.add(j);group.push(j)}
  }
  groups.push(group.sort((a,b)=>a-b));
 });
 return groups;
}

export function unionClusters(size:number,edges:readonly Edge[]):number[][]{
 const parents=Array.from({length:size},(_,i)=>i);
 const root=(n:number)=>{while(parents[n]!==n){parents[n]=parents[parents[n]];n=parents[n]}return n};
 for(const [a,b] of edges){const x=root(a),y=root(b);if(x!==y)parents[Math.max(x,y)]=Math.min(x,y)}
 const groups=new Map<number,number[]>();
 parents.forEach((_,i)=>{const r=root(i),group=groups.get(r);if(group)group.push(i);else groups.set(r,[i])});
 return [...groups.values()];
}

// Membership compares canonicalized sets of original frame indices. Order compares
// the raw nested index arrays emitted by each algorithm (no extra normalization).
export function compareCandidates(a:readonly (readonly number[])[], b:readonly (readonly number[])[]){
 const canonical=(groups:readonly (readonly number[])[])=>groups
  .map(group=>JSON.stringify([...group].sort((x,y)=>x-y))).sort();
 return {
  sameMembership:JSON.stringify(canonical(a))===JSON.stringify(canonical(b)),
  sameOrder:JSON.stringify(a)===JSON.stringify(b),
 };
}

export function analyzeCloud(points:readonly Point[]=frame, input:Readonly<CloudOptions>=defaultCloudOptions){
 const finite=(value:number,fallback:number)=>Number.isFinite(value)?value:fallback;
 const min=finite(input.heightMin,defaultCloudOptions.heightMin);
 const max=finite(input.heightMax,defaultCloudOptions.heightMax);
 const options:CloudOptions={heightMin:Math.min(min,max),heightMax:Math.max(min,max),
  clusterRadius:Math.max(.01,finite(input.clusterRadius,defaultCloudOptions.clusterRadius))};
 const kept=heightGate(points,options.heightMin,options.heightMax);
 const filtered=kept.map(i=>points[i]);
 const toOriginal=(group:readonly number[])=>group.map(i=>kept[i]);
 const baseline=floodClusters(filtered.length,kdEdges(filtered,options.clusterRadius)).map(toOriginal);
 const candidate=unionClusters(filtered.length,gridEdges(filtered,options.clusterRadius)).map(toOriginal);
 const isCandidate=(group:readonly number[])=>group.length>=minCandidatePoints;
 const baselineCandidates=baseline.filter(isCandidate),gridCandidates=candidate.filter(isCandidate);
 const largestCandidateSize=gridCandidates.reduce((size,group)=>Math.max(size,group.length),0);
 const status=!kept.length?'empty':!gridCandidates.length?'no-candidates':
  largestCandidateSize>=denseCandidatePoints?'dense':'normal';
 return {options,kept,baseline,candidate,baselineCandidates,gridCandidates,largestCandidateSize,
  ...compareCandidates(baselineCandidates,gridCandidates),status} as const;
}

const defaults=analyzeCloud();
export const {kept,baseline,candidate,sameMembership}=defaults;
export const candidates=defaults.gridCandidates;
export function center(ids:readonly number[],points:readonly Point[]=frame):Point{
 const [x,y,z]=ids.reduce(([a,b,c],i)=>[a+points[i][0],b+points[i][1],c+points[i][2]],[0,0,0]);
 return [x/ids.length,y/ids.length,z/ids.length];
}
