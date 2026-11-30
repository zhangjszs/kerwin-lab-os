import React from 'react';
import {projects,appById} from '../registry/apps';
import type {AppContext} from '../core/contracts';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';
import {ProjectPreview,projectStatus} from '../components/ProjectPreview';
export default class Explorer extends React.Component<AppContext,{query:string;category:string;selected:string|null}>{
 state={query:'',category:'All projects',selected:null as string|null};
 render(){
  const categories=['All projects',...new Set(projects.map(p=>p.category))];
  const words=this.state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered=projects.filter(p=>(this.state.category==='All projects'||p.category===this.state.category)&&words.every(word=>[p.name,p.description,p.subtitle,...p.tags,p.category].join(' ').toLowerCase().includes(word)));
  const selected=projects.find(p=>p.id===this.state.selected);
  return <div className="explorer"><aside className="explorer-sidebar"><span className="eyebrow">Library</span>{categories.map(c=><button className={this.state.category===c?'selected':''} key={c} onClick={()=>this.setState({category:c,selected:null})}><Icon name={c==='Simulation'||c==='Robotics'?'flask':c==='Web'?'globe':'folder'} size={17}/>{c}</button>)}<div className="sidebar-bottom">{projects.length} public entries</div></aside>
   <div className="explorer-main">{selected?<><button className="quiet small back-to-projects" onClick={()=>this.setState({selected:null})}>← All results</button><ProjectPreview project={selected}/></>:<>
    <div className="section-title"><h2>{this.state.category}</h2><span className="muted tiny">{filtered.length} items</span></div>
    <label className="search"><Icon name="search" size={18}/><input aria-label="Search projects" placeholder="Search projects…" value={this.state.query} onChange={e=>this.setState({query:e.target.value})}/></label>
    {filtered.map(p=><article key={p.id} className="project-entry"><div className="project-icon"><AppIcon name={(p.appId&&appById(p.appId)?.icon)||(p.category==='Simulation'||p.category==='Robotics'?'flask':'globe')}/></div><div className="project-description"><h3>{p.name}</h3><p className="muted">{p.subtitle}</p><span className="project-status">{projectStatus(p)} · {p.role??'Project'}</span><p>{p.description}</p><div className="tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div><div className="entry-actions"><button className="quiet small" aria-label={'Details for '+p.name} onClick={()=>this.setState({selected:p.id})}>Details <Icon name="arrow" size={14}/></button>{p.appId&&<button className="primary small" onClick={()=>this.props.openApp(p.appId!)}>Open in OS <Icon name="arrow" size={14}/></button>}<a className="quiet small" href={p.url} target="_blank" rel="noreferrer">{p.status==='source'?'Repository':'Standalone'} <Icon name="external" size={14}/></a>{p.repo&&p.status!=='source'&&<a className="quiet small" href={'https://github.com/'+p.repo} target="_blank" rel="noreferrer">Source <Icon name="code" size={14}/></a>}</div></div></article>)}
    {!filtered.length&&<p className="empty">No projects match your search.</p>}
   </>}</div></div>
 }
}
