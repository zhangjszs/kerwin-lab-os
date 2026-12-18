import {writePerceptionParams} from '../core/perception-link';
import {PID_PRESET_PARAM} from '../core/pid-share';
import {projects} from './apps';
import {notes} from './notes';
import {profile} from './profile';
import {buildLabRegistry} from '../core/lab';
import {experimentLab,isExperimentId} from './experiments';
import {benchmarkLab} from './benchmark-evidence';
import {buildVirtualFiles} from '../core/virtual-files';
export const labRegistry=buildLabRegistry(projects,notes,profile.interests,profile.about,'https://github.com/zhangjszs/kerwin-lab-os/blob/main/src/content/',{nodes:[...experimentLab.nodes,...benchmarkLab.nodes],edges:[...experimentLab.edges,...benchmarkLab.edges]});
export const virtualFiles=buildVirtualFiles(labRegistry,projects);
export const labById=(id:string)=>labRegistry.nodes.find(node=>node.id===id);
import type {ContentAppId} from '../core/contracts';
export const isContentApp=(id:string|null):id is ContentAppId=>id==='explorer'||id==='notebook'||id==='graph'||id==='files'||id==='playground';
export const contentParam:Record<ContentAppId,string>={explorer:'project',notebook:'note',graph:'node',files:'path',playground:'experiment'};
export function validContent(app:ContentAppId,id:string){
 return app==='playground'?isExperimentId(id):app==='files'?virtualFiles.has(id):app==='graph'?!!labById(id):app==='explorer'?projects.some(p=>p.id===id):notes.some(n=>n.id===id);
}
export function readContentId(app:string|null,params:URLSearchParams):string|null{
 if(!isContentApp(app))return null;
 const id=params.get(contentParam[app]);return id&&validContent(app,id)?id:null;
}
export function contentHref(app:ContentAppId,id:string,href:string=location.href):string{
 const url=new URL(href);for(const key of Object.values(contentParam))url.searchParams.delete(key);
 url.searchParams.set('open',app);if(validContent(app,id))url.searchParams.set(contentParam[app],id);
 url.searchParams.delete(PID_PRESET_PARAM);writePerceptionParams(url.searchParams);url.hash='';return url.href;
}
