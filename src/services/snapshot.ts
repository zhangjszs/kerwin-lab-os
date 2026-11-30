import type {Snapshot} from '../core/contracts';
import {parseSnapshot} from '../core/snapshot';
import {projects} from '../registry/apps';
let pending:Promise<Snapshot>|null=null;
export function getSnapshot():Promise<Snapshot>{
 if(!pending)pending=fetch('./github-snapshot.json',{cache:'no-cache'}).then(async response=>{
  if(!response.ok)throw Error('Snapshot unavailable');
  return parseSnapshot(await response.json(),new Set(projects.flatMap(p=>p.repo?[p.repo]:[])));
 }).catch(error=>{pending=null;throw error});
 return pending;
}
