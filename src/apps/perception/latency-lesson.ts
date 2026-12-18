// Fixed-cycle teaching clock, not logged ROS timings or hardware response.
export const cycleMs=20;
export const deliveryMs=2;
export const computeMs=[14,7] as const;
export function timingFor(arrival:number,compute:number,delay=deliveryMs){
 const ready=arrival+compute;
 // This toy scheduler includes work ready exactly at a tick.
 const publish=Math.ceil(ready/cycleMs)*cycleMs;
 const receive=publish+delay;
 return {arrival,compute,ready,publish,receive,wait:publish-ready,elapsed:receive-arrival};
}
export function latencyExample(phase:number){
 const arrival=Math.min(19,Math.max(0,Math.round(phase)));
 return computeMs.map(duration=>timingFor(arrival,duration));
}
