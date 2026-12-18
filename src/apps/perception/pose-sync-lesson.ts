// Teaching timeline in milliseconds relative to the F001 lidar timestamp.
// Device and arrival times are mapped to a common clock for this fixture only.
export type PoseSample = {id:string;stamp:number;arrival:number};
export const lidarStamp=0;
export const lidarArrival=10;
export const defaultCArrival=28;
export const poseSamples:readonly PoseSample[]=[
 {id:'A',stamp:-18,arrival:6},
 {id:'B',stamp:-4,arrival:18},
 {id:'C',stamp:-1,arrival:defaultCArrival},
 {id:'D',stamp:3,arrival:15},
];
export function withCArrival(arrival:number):readonly PoseSample[]{
 const cArrival=Number.isFinite(arrival)?Math.max(0,arrival):defaultCArrival;
 return cArrival===defaultCArrival?poseSamples:poseSamples.map(sample=>sample.id==='C'?{...sample,arrival:cArrival}:sample);
}

export function classifyPose(sample:PoseSample,deadline:number,maxAge:number):'future'|'late'|'stale'|'eligible'{
 if(sample.stamp>lidarStamp)return 'future';
 if(sample.arrival>deadline)return 'late';
 if(lidarStamp-sample.stamp>maxAge)return 'stale';
 return 'eligible';
}
export function selectPose(samples:readonly PoseSample[],deadline:number,maxAge:number):PoseSample|null{
 let pose:PoseSample|null=null;
 for(const sample of samples)if(classifyPose(sample,deadline,maxAge)==='eligible'&&
  (!pose||sample.stamp>pose.stamp||(sample.stamp===pose.stamp&&sample.arrival<pose.arrival)))pose=sample;
 return pose;
}
