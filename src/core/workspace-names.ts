import type {WorkspaceId} from './contracts';
import {WORKSPACES} from './windows';

export type WorkspaceNames=Partial<Record<WorkspaceId,string>>;
export const WORKSPACE_NAME_LIMIT=32;

export function workspaceNamesFrom(value:unknown):WorkspaceNames{
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const input=value as Record<string,unknown>,result:WorkspaceNames={};
 for(const id of WORKSPACES){
  const raw=input[id];
  if(typeof raw!=='string')continue;
  const clean=raw.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim();
  const name=Array.from(clean).slice(0,WORKSPACE_NAME_LIMIT).join('').trimEnd();
  if(name)result[id]=name;
 }
 return result;
}
