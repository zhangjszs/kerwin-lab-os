import type {Snapshot} from '../core/contracts';
export async function getSnapshot():Promise<Snapshot>{
  const response=await fetch('./github-snapshot.json',{cache:'no-cache'});if(!response.ok)throw new Error('Snapshot unavailable');
  const data:unknown=await response.json();
  if(!data||typeof data!=='object'||!('entries' in data)||!Array.isArray(data.entries))throw new Error('Invalid snapshot');
  const snapshot=data as Snapshot;
  return {...snapshot,entries:snapshot.entries.filter(e=>e&&typeof e.repo==='string'&&['ok','stale','unavailable'].includes(e.status))};
}
