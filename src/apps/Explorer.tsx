import {LanguageContext,translate} from '../core/i18n';
import React from 'react';
import {projects,appById} from '../registry/apps';
import {contentHref} from '../registry/lab';
import type {AppContext} from '../core/contracts';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';
import {ProjectPreview,projectStatus} from '../components/ProjectPreview';
import {ProjectLinks} from '../components/ProjectLinks';
import {showcaseLabels} from '../core/showcase';
export default class Explorer extends React.Component<AppContext,{query:string;category:string;selected:string|null}>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
 state={query:'',category:'All projects',selected:(this.props.projectSelection?.id??null) as string|null};
 componentDidUpdate(prev:AppContext){if(prev.projectSelection!==this.props.projectSelection){if(this.props.projectSelection){if(this.state.selected!==this.props.projectSelection.id)this.setState({selected:this.props.projectSelection.id,query:'',category:'All projects'});}else this.setState({selected:null});}}
 render(){const t=(text:string,vars?:Record<string,string|number>)=>translate(this.context.language,text,vars);
  const categories=['All projects',...new Set(projects.map(p=>p.category))];
  const words=this.state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered=projects.filter(p=>(this.state.category==='All projects'||p.category===this.state.category)&&words.every(word=>[p.name,p.description,p.subtitle,...p.tags,p.category,t(p.name),t(p.description),t(p.subtitle),t(p.category)].join(' ').toLowerCase().includes(word)));
  const selected=projects.find(p=>p.id===this.state.selected);
  return <div className="explorer"><aside className="explorer-sidebar"><span className="eyebrow">{t("Library")}</span>{categories.map(c=><button className={this.state.category===c?'selected':''} key={c} onClick={()=>{if(this.state.selected)this.props.openContent('explorer',null);this.setState({category:c,selected:null})}}><Icon name={c==='Simulation'||c==='Robotics'?'flask':c==='Web'?'globe':'folder'} size={17}/>{t(c)}</button>)}<div className="sidebar-bottom">{t('{count} public entries',{count:projects.length})}</div></aside>
   <div className="explorer-main">{selected?<><button className="quiet small back-to-projects" onClick={()=>{this.props.openContent('explorer',null);this.setState({selected:null})}}>{t("← All results")}</button><a className="quiet small" href={contentHref('explorer',selected.id)} target="_blank" rel="noopener noreferrer">{t('Direct link')}</a><ProjectPreview project={selected}/></>:<>
    <div className="section-title"><h2>{t(this.state.category)}</h2><span className="muted tiny">{t('{count} items',{count:filtered.length})}</span></div>
    <label className="search"><Icon name="search" size={18}/><input aria-label={t("Search projects")} placeholder={t("Search projects…")} value={this.state.query} onChange={e=>this.setState({query:e.target.value})}/></label>
    {filtered.map(p=><article key={p.id} className="project-entry"><div className="project-icon"><AppIcon name={(p.appId&&appById(p.appId)?.icon)||(p.category==='Simulation'||p.category==='Robotics'?'flask':'globe')}/></div><div className="project-description"><h3>{t(p.name)}</h3><p className="muted">{t(p.subtitle)}</p><span className="project-status">{t(showcaseLabels[p.showcaseType])} · {t(projectStatus(p))} · {t(p.role??'Project')}</span><p>{t(p.description)}</p><div className="tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div>{!!p.highlights?.length&&<p className="entry-highlight"><Icon name="check" size={15}/> {t(p.highlights[0])}</p>}<div className="entry-actions"><button className="quiet small" aria-label={t('Details for {name}',{name:t(p.name)})} onClick={()=>{this.setState({selected:p.id});this.props.openContent('explorer',p.id)}}>{t("Details")} <Icon name="arrow" size={14}/></button>{p.appId&&<button className="quiet small" onClick={()=>this.props.openApp(p.appId!)}>{t("Open in OS")} <Icon name="arrow" size={14}/></button>}</div><ProjectLinks project={p} compact/></div></article>)}
    {!filtered.length&&<p className="empty">{t("No projects match your search.")}</p>}
   </>}</div></div>
 }
}
