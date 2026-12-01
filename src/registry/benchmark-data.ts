import base from '../data/ros2/trackdrive-baseline.json';
import profile from '../data/ros2/trackdrive-profiler.json';
import track from '../data/ros2/trackdrive-loop.csv?raw';
import {parseBenchmark,compareBenchmarks,parseTrackCSV} from '../core/benchmark';
export const baseline=parseBenchmark(base),profiler=parseBenchmark(profile);
export const benchmarkComparison=compareBenchmarks(baseline,profiler);
export const trackCones=parseTrackCSV(track);
