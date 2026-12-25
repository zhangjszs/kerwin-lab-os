// Projected archived simulation records, not live telemetry or safety certification.
export const benchmarkMetrics=[
 {key:'best_valid_lap_time_s',label:'Best valid lap time',unit:'s'},
 {key:'rmse_lateral_m',label:'Lateral RMSE',unit:'m'},
 {key:'max_abs_cross_track_m',label:'Maximum cross-track error',unit:'m'},
 {key:'max_speed_mps',label:'Maximum speed',unit:'m/s'},
 {key:'collision_events',label:'Collision events',unit:''},
 {key:'out_of_bounds_events',label:'Out-of-bounds events',unit:''}
] as const;
export type BenchmarkMetric=typeof benchmarkMetrics[number]['key'];
export type Benchmark={trackVersion:string;controller:string;status:string;sampleCount:number;metrics:Record<BenchmarkMetric,number>};
export function parseBenchmark(value:unknown):Benchmark{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid benchmark record');
 const row=value as Record<string,unknown>;
 if(row.schema!=='fsac.benchmark.kpi/v1'||row.track_version!=='trackdrive-loop/v1'||row.controller_name!=='PurePursuit'||row.run_status!=='finished'||row.finished!==true||row.timed_out!==false||row.closed_circuit!==true||typeof row.valid_laps!=='number'||!Number.isSafeInteger(row.valid_laps)||row.valid_laps<1)throw Error('Unexpected benchmark identity or run status');
 const metrics={} as Benchmark['metrics'];
 for(const {key} of benchmarkMetrics){
  const v=row[key];
  if(typeof v!=='number'||!Number.isFinite(v)||v<0||((key==='collision_events'||key==='out_of_bounds_events')&&!Number.isSafeInteger(v)))throw Error('Invalid benchmark metric: '+key);
  metrics[key]=v;
 }
 if(typeof row.total_samples!=='number'||!Number.isSafeInteger(row.total_samples)||row.total_samples<1||metrics.best_valid_lap_time_s<=0)throw Error('Invalid sample count or lap time');
 return {trackVersion:row.track_version,controller:row.controller_name,status:row.run_status,sampleCount:row.total_samples,metrics};
}
export function compareBenchmarks(base:Benchmark,other:Benchmark){
 if(base.trackVersion!==other.trackVersion||base.controller!==other.controller)throw Error('Incompatible benchmark identity');
 return benchmarkMetrics.map(metric=>({ ...metric,baseline:base.metrics[metric.key],profiler:other.metrics[metric.key],delta:other.metrics[metric.key]-base.metrics[metric.key]}));
}
export type TrackCone={x:number;y:number;type:number};
export function parseTrackCSV(raw:string):TrackCone[]{
 if(raw.length>100000)throw Error('Track fixture too large');
 const data=raw.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
 if(!data.length||data.length>5000)throw Error('Invalid track fixture count');
 return data.map(line=>{
  const parts=line.split(',');
  if(parts.length!==3||parts.some(v=>!v.trim()||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v.trim())))throw Error('Invalid track row');
  const [x,y,type]=parts.map(Number);
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>10000||Math.abs(y)>10000||!Number.isInteger(type)||type<0||type>3)throw Error('Invalid track coordinates');
  return {x,y,type};
 });
}
