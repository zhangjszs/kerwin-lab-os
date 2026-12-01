import type {LabRegistry} from '../core/lab';
const root='https://github.com/zhangjszs/ROS2-LTS-Final/blob/24bb439805222c1357a3bb31e0f75c307e6fbccd/';
export const rosEvidence={
 revision:'24bb439805222c1357a3bb31e0f75c307e6fbccd',
 baseline:root+'benchmarks/baseline/trackdrive.trackdrive-loop.v1.json',
 profiler:root+'benchmarks/baseline/trackdrive.trackdrive-loop.v1.profiler.json',
 track:root+'src/simulation/vehicle_simulator/tracks/trackdrive_loop.csv',
 license:root+'LICENSE'
} as const;
export const benchmarkLab:LabRegistry={
 nodes:[{id:'resource:trackdrive-benchmarks',kind:'resource',title:'Trackdrive benchmark records',summary:'Published simulator baseline and profiler records; not field measurements.',sources:[rosEvidence.baseline,rosEvidence.profiler,rosEvidence.track],tags:['ROS 2','PurePursuit','Trackdrive','Benchmark']}],
 edges:[{from:'project:ros2',to:'resource:trackdrive-benchmarks',relation:'evidence'},{from:'note:robotics',to:'resource:trackdrive-benchmarks',relation:'documentation'}]
};
