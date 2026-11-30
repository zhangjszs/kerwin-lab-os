import {LanguageContext,translate} from '../core/i18n';
import React from 'react';
import type {AppContext,AppDefinition} from '../core/contracts';
import {isReadyMessage,sendTheme,sendVisibility} from '../core/bridge';
import {resolveProjectEmbed} from '../core/showcase';
import {Icon} from '../design-system/Icon';
import {projects} from '../registry/apps';
import {ProjectPreview} from '../components/ProjectPreview';
type Props=AppContext&{app:AppDefinition};
export default class EmbedApp extends React.Component<Props,{loaded:boolean;ready:boolean;timeout:boolean;attempt:number}>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
 state={loaded:false,ready:false,timeout:false,attempt:0};private frame:HTMLIFrameElement|null=null;private timer:number|undefined;
 private project=projects.find(p=>p.appId===this.props.app.id);private url=resolveProjectEmbed(this.project,window.location.origin);private allowed=!!this.url;
 componentDidMount(){if(!this.allowed)return;window.addEventListener('message',this.onMessage);document.addEventListener('visibilitychange',this.sync);this.startTimer();}
 componentWillUnmount(){window.removeEventListener('message',this.onMessage);document.removeEventListener('visibilitychange',this.sync);window.clearTimeout(this.timer);}
 componentDidUpdate(prev:Props){if(prev.theme!==this.props.theme||prev.active!==this.props.active||prev.visible!==this.props.visible)this.sync();}
 private startTimer(){window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{if(!this.state.ready)this.setState({timeout:true})},8000);}
 private sync=()=>{if(!this.state.ready||this.state.timeout)return;const target=this.frame?.contentWindow??null;sendTheme(target,this.url!.origin,this.props.theme);sendVisibility(target,this.url!.origin,this.props.visible&&!document.hidden,this.props.active&&!document.hidden);};
 private onMessage=(e:MessageEvent)=>{if(!this.allowed||this.state.timeout||!isReadyMessage(e,this.url!.origin,this.frame?.contentWindow??null))return;window.clearTimeout(this.timer);this.setState({ready:true,timeout:false},this.sync);};
 private onLoad=()=>{this.setState({loaded:true});if(this.state.ready)this.sync();};
 private retry=()=>{if(!this.allowed)return;this.setState(s=>({attempt:s.attempt+1,loaded:false,ready:false,timeout:false}),()=>this.startTimer());};
 render(){const t=(text:string,vars?:Record<string,string|number>)=>translate(this.context.language,text,vars);const {app}=this.props;const project=this.project;
  if(!project)return <div className="empty"><h2>{t(app.name)}</h2><p>{t(app.subtitle)}</p><a className="primary" href={app.url} target="_blank" rel="noopener noreferrer">{t('Open online demo')}</a></div>;
  if(!this.allowed||this.state.timeout)return <ProjectPreview project={project} app={app} notice={!this.allowed?'isolated':'unconfirmed'} onRetry={this.allowed?this.retry:undefined}/>;
  return <div className="embed"><div className="embed-bar"><span><Icon name="globe" size={16}/>{t(this.state.ready?'Bridge connected':this.state.loaded?'Frame loaded · awaiting bridge':'Loading external app…')}</span><button className="quiet small" onClick={this.retry}>{t('Retry')}</button><a className="quiet small" href={app.url} target="_blank" rel="noopener noreferrer">{t('Open standalone')} <Icon name="external" size={13}/></a></div><div className="embed-body">{!this.state.loaded&&<div className="embed-loading"><div className="spinner"/>{t('Connecting to {name}…',{name:t(app.name)})}</div>}<iframe key={this.state.attempt} ref={el=>{this.frame=el}} src={this.url!.href} title={app.name+' external demo'} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" onLoad={this.onLoad}/></div></div>;
 }
}
