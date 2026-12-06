import type {AppDefinition,ProjectDefinition} from './contracts';

const identity=(text:string)=>text;
function index<T extends {id:string;name:string}>(items:readonly T[],fields:(item:T,localizedName:string)=>string[],translate:(text:string)=>string){
  return items.map(item=>{
    const id=item.id.toLowerCase(),name=item.name.toLowerCase(),localizedName=translate(item.name);
    return {item,names:[id,name,localizedName.toLowerCase()],haystack:[id,name,...fields(item,localizedName)].join(' ').toLowerCase()};
  });
}
function matches<T>(entries:readonly {item:T;names:string[];haystack:string}[],q:string,words:string[]){
  const exact:T[]=[],prefix:T[]=[],other:T[]=[];
  for(const entry of entries){
    if(!words.every(word=>entry.haystack.includes(word)))continue;
    (entry.names.includes(q)?exact:entry.names.some(name=>name.startsWith(q))?prefix:other).push(entry.item);
  }
  return exact.concat(prefix,other);
}
// Local deterministic search. Compile on the first nonempty query, once per catalog/locale.
export function createWorkspaceSearch(apps:readonly AppDefinition[],projects:readonly ProjectDefinition[],translate=identity){
  const compileApps=()=>index(apps,(a,name)=>[a.subtitle,name,translate(a.subtitle)],translate);
  const compileProjects=()=>index(projects,(p,name)=>[p.subtitle,p.description,p.category,...p.tags,p.repo??'',
    name,translate(p.subtitle),translate(p.description),translate(p.category)],translate);
  let appIndex:ReturnType<typeof compileApps>|undefined,projectIndex:ReturnType<typeof compileProjects>|undefined;
  return (query:string)=>{
    const q=query.trim().toLowerCase();
    if(!q)return {apps:[...apps],projects:[] as ProjectDefinition[]};
    const words=q.split(/\s+/);
    return {apps:matches(appIndex??=compileApps(),q,words),projects:matches(projectIndex??=compileProjects(),q,words)};
  };
}
export function searchWorkspace(query:string,apps:readonly AppDefinition[],projects:readonly ProjectDefinition[],translate=identity){
  return createWorkspaceSearch(apps,projects,translate)(query);
}
