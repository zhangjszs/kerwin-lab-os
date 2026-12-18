// URL-only state: never persisted with the desktop layout or read by other apps.
export const perceptionScenarios=['stable','replace','revoke','restart'] as const;
export type PerceptionScenario=typeof perceptionScenarios[number];
export const standaloneLessons=['cloud','pose','clearance','handoff','latency'] as const;
export type StandaloneLesson=typeof standaloneLessons[number];
export type PipelineLink={lesson:'pipeline';step:number;scenario:PerceptionScenario};
export type PerceptionLink=PipelineLink|{lesson:StandaloneLesson};
export type PerceptionSelection={link:PerceptionLink;request:number};
const paramsOwned=['lesson','step','scenario'] as const;
const legacy=new Map<string,PipelineLink>([
 ['clustering',{lesson:'pipeline',step:3,scenario:'stable'}],
 ['timing',{lesson:'pipeline',step:7,scenario:'stable'}],
 ['geometry',{lesson:'pipeline',step:5,scenario:'stable'}],
 ['scheduling',{lesson:'pipeline',step:7,scenario:'stable'}],
 ['delivery',{lesson:'pipeline',step:8,scenario:'restart'}],
]);
export function readPerceptionLink(params:URLSearchParams):PerceptionLink|undefined{
 if(params.get('open')!=='perception')return;
 const lesson=params.get('lesson');
 if((standaloneLessons as readonly (string|null)[]).includes(lesson))return {lesson:lesson as StandaloneLesson};
 if(lesson!=='pipeline')return legacy.get(lesson??'');
 const step=params.get('step');
 const scenario=params.get('scenario');
 return {lesson,step:step&&/^[1-8]$/.test(step)?Number(step):1,
  scenario:(perceptionScenarios as readonly (string|null)[]).includes(scenario)?scenario as PerceptionScenario:'stable'};
}
export function writePerceptionParams(params:URLSearchParams,link?:PerceptionLink){
 for(const field of paramsOwned)params.delete(field);
 if(params.get('open')!=='perception'||!link)return;
 params.set('lesson',link.lesson);
 if(link.lesson==='pipeline'){
  params.set('step',String(link.step));
  params.set('scenario',link.scenario);
 }
}

// A shared position names a lesson, not the sender's URL state or experiment inputs.
export function pipelineShareHref(href:string,step:number,scenario:PerceptionScenario){
 const url=new URL(href);
 url.username='';url.password='';url.hash='';url.search='?open=perception';
 writePerceptionParams(url.searchParams,{lesson:'pipeline',step,scenario});
 return url.href;
}
