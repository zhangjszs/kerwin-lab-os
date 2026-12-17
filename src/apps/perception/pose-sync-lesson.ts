// Teaching timeline in milliseconds relative to the F001 lidar timestamp.
// Device and arrival times are mapped to a common clock for this fixture only.
export type PoseSample = {id:string;stamp:number;arrival:number};
export const lidarArrival=10;
export const poseSamples:readonly PoseSample[]=[
 {id:'A',stamp:-18,arrival:6},
 {id:'B',stamp:-4,arrival:18},
 {id:'C',stamp:-1,arrival:28},
 {id:'D',stamp:3,arrival:15},
];
export function classifyPose(sample:PoseSample,deadline:number,maxAge:number){
 if(sample.stamp>0)return 'future';
 if(sample.arrival>deadline)return 'late';
 if(-sample.stamp>maxAge)return 'stale';
 return 'eligible';
}
export function selectPose(samples:readonly PoseSample[],deadline:number,maxAge:number):PoseSample|null{
 let pose:PoseSample|null=null;
 for(const sample of samples)if(classifyPose(sample,deadline,maxAge)==='eligible'&&
  (!pose||sample.stamp>pose.stamp||(sample.stamp===pose.stamp&&sample.arrival<pose.arrival)))pose=sample;
 return pose;
}
