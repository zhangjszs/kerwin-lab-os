import React from 'react';
import type {AppContext,AppDefinition,ProjectDefinition} from '../core/contracts';
import {embedURL,isReadyMessage,sendTheme,sendVisibility} from '../core/bridge';
import {Icon} from '../design-system/Icon';
import {projects} from '../registry/apps';
import {ProjectPreview} from '../components/ProjectPreview';
type Props=AppContext&{app:AppDefinition};
export default class EmbedApp extends React.Component<Props,{loaded:boolean;ready:boolean;timeout:boolean;attempt:number}>{
 state={loaded:false,ready:false,timeout:false,attempt:0};private frame:HTMLIFrameElement|null=null;private timer:number|undefined;
 private url=embedURL(this.props.app.url!);private allowed=this.url.origin!==window.location.origin;
 componentDidMount(){if(!this.allowed)return;window.addEventListener('message',this.onMessage);document.addEventListener('visibilitychange',this.sync);this.startTimer();}
 componentWillUnmount(){window.removeEventListener('message',this.onMessage);document.removeEventListener('visibilitychange',this.sync);window.clearTimeout(this.timer);}
 componentDidUpdate(prev:Props){if(prev.theme!==this.props.theme||prev.active!==this.props.active||prev.visible!==this.props.visible)this.sync();}
 private startTimer(){window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{if(!this.state.ready)this.setState({timeout:true})},8000);}
 private sync=()=>{if(!this.state.ready||this.state.timeout)return;const target=this.frame?.contentWindow??null;sendTheme(target,this.url.origin,this.props.theme);sendVisibility(target,this.url.origin,this.props.visible&&!document.hidden,this.props.active&&!document.hidden);};
 private onMessage=(e:MessageEvent)=>{if(!this.allowed||this.state.timeout||!isReadyMessage(e,this.url.origin,this.frame?.contentWindow??null))return;window.clearTimeout(this.timer);this.setState({ready:true,timeout:false},this.sync);};
 private onLoad=()=>{this.setState({loaded:true});if(this.state.ready)this.sync();};
 private retry=()=>{if(!this.allowed)return;this.setState(s=>({attempt:s.attempt+1,loaded:false,ready:false,timeout:false}),()=>this.startTimer());};
 render(){const {app}=this.props;const project:ProjectDefinition=projects.find(p=>p.appId===app.id)??{id:app.id,name:app.name,subtitle:app.subtitle,description:'Explore the independent project on its own website.',category:'Project',tags:[],url:app.url!,color:app.color,status:'demo'};
  if(!this.allowed||this.state.timeout)return <ProjectPreview project={project} app={app} notice={!this.allowed?'isolated':'unconfirmed'} onRetry={this.allowed?this.retry:undefined}/>;
  return <div className="embed"><div className="embed-bar"><span><Icon name="globe" size={16}/>{this.state.ready?'Bridge connected':this.state.loaded?'Frame loaded · awaiting bridge':'Loading external app…'}</span><button className="quiet small" onClick={this.retry}>Retry</button><a className="quiet small" href={app.url} target="_blank" rel="noreferrer">Open standalone <Icon name="external" size={13}/></a></div><div className="embed-body">{!this.state.loaded&&<div className="embed-loading"><div className="spinner"/>Connecting to {app.name}…</div>}<iframe key={this.state.attempt} ref={el=>{this.frame=el}} src={this.url.href} title={app.name+' external demo'} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" onLoad={this.onLoad}/></div></div>;
 }
}
