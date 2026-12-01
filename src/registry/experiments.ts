import type {LabRegistry} from '../core/lab';
const source='https://github.com/zhangjszs/kerwin-lab-os/blob/main/src/core/experiments.ts';
export const experiments=[
 {id:'astar',title:'A* path planning',summary:'Compare shortest paths on a four-neighbor grid.',tags:['A*','Robotics','Path planning'],source,projectId:'ros2',noteId:'robotics'},
 {id:'pid',title:'PID control',summary:'Explore a fixed-step first-order feedback model.',tags:['PID','Control','Simulation'],source,projectId:'ros2',noteId:'robotics'}
] as const;
export type ExperimentId=typeof experiments[number]['id'];
export function isExperimentId(id:string):id is ExperimentId{return experiments.some(e=>e.id===id)}
export const experimentLab:LabRegistry={
 nodes:experiments.map(e=>({id:'experiment:'+e.id,kind:'experiment',title:e.title,summary:e.summary,tags:e.tags,sources:[e.source],target:{app:'playground',id:e.id}})),
 edges:experiments.flatMap(e=>[{from:'experiment:'+e.id,to:'project:'+e.projectId,relation:'research' as const},{from:'experiment:'+e.id,to:'note:'+e.noteId,relation:'documentation' as const}])
};
