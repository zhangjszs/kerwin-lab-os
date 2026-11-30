import type {AppDefinition,ProjectDefinition} from './contracts';

// A small deterministic local index. No network, private data or full-text crawling.
export function searchWorkspace(query:string,apps:readonly AppDefinition[],projects:readonly ProjectDefinition[],translate:(text:string)=>string=(text)=>text){
  const q=query.trim().toLowerCase();
  if(!q)return {apps:[...apps],projects:[] as ProjectDefinition[]};
  const words=q.split(/\s+/);
  function rank(id:string,name:string,fields:string[]){
    const n=name.toLowerCase(),localized=translate(name).toLowerCase(),i=id.toLowerCase(),haystack=[i,n,...fields].join(' ').toLowerCase();
    if(!words.every(word=>haystack.includes(word)))return -1;
    if(i===q||n===q||localized===q)return 3;
    if(i.startsWith(q)||n.startsWith(q)||localized.startsWith(q))return 2;
    return 1;
  }
  function sorted<T extends {id:string;name:string}>(items:readonly T[],fields:(item:T)=>string[]){
    return items.map(item=>({item,score:rank(item.id,item.name,fields(item))}))
      .filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).map(x=>x.item);
  }
  return {apps:sorted(apps,a=>[a.subtitle,translate(a.name),translate(a.subtitle)]),projects:sorted(projects,p=>[p.subtitle,p.description,p.category,...p.tags,p.repo??'',translate(p.name),translate(p.subtitle),translate(p.description),translate(p.category)])};
}
