import React from 'react';
import type {AppContext,AppDefinition} from '../core/contracts';
import {embedURL,isReadyMessage,sendTheme,sendVisibility} from '../core/bridge';
import {Icon} from '../design-system/Icon';
type Props=AppContext&{app:AppDefinition};
export default class EmbedApp extends React.Component<Props,{loaded:boolean;ready:boolean;timeout:boolean;attempt:number}>{
  state={loaded:false,ready:false,timeout:false,attempt:0};private frame:HTMLIFrameElement|null=null;private timer:number|undefined;
  private url=embedURL(this.props.app.url!);private allowed=this.url.origin!==window.location.origin;
  componentDidMount(){window.addEventListener('message',this.onMessage);document.addEventListener('visibilitychange',this.sync);this.startTimer();}
  componentWillUnmount(){window.removeEventListener('message',this.onMessage);document.removeEventListener('visibilitychange',this.sync);window.clearTimeout(this.timer);}
  componentDidUpdate(prev:Props){if(prev.theme!==this.props.theme||prev.active!==this.props.active||prev.visible!==this.props.visible)this.sync();}
  private startTimer(){window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>this.setState({timeout:true}),8000);}
  private sync=()=>{if(!this.state.ready)return;const target=this.frame?.contentWindow??null;sendTheme(target,this.url.origin,this.props.theme);sendVisibility(target,this.url.origin,this.props.visible&&!document.hidden,this.props.active&&!document.hidden);};
  private onMessage=(e:MessageEvent)=>{if(!isReadyMessage(e,this.url.origin,this.frame?.contentWindow??null))return;window.clearTimeout(this.timer);this.setState({ready:true,timeout:false},this.sync);};
  private onLoad=()=>{this.setState({loaded:true});if(!this.state.ready)this.startTimer();else this.sync();};
  private retry=()=>{this.setState(s=>({attempt:s.attempt+1,loaded:false,ready:false,timeout:false}),()=>this.startTimer());};
  render(){const {app}=this.props;return <div className="embed"><div className="embed-bar"><span><Icon name="globe" size={16}/>{this.state.ready?'Bridge connected':this.state.timeout?'Bridge not confirmed':this.state.loaded?'Frame loaded · awaiting bridge':'Loading external app…'}</span><button className="quiet small" onClick={this.retry}>Retry</button><a className="quiet small" href={app.url} target="_blank" rel="noreferrer">Open standalone <Icon name="external" size={13}/></a></div>{!this.allowed?<div className="embed-notice">Same-origin embedding is blocked by the OS sandbox. Use the standalone link.</div>:<div className="embed-body">{!this.state.loaded&&!this.state.timeout&&<div className="embed-loading"><div className="spinner"/>Connecting to {app.name}…</div>}{this.state.timeout&&!this.state.ready&&<div className="embed-notice">The remote site may not implement the OS bridge or may block embedding. The standalone link remains available.</div>}<iframe key={this.state.attempt} ref={el=>{this.frame=el}} src={this.url.href} title={app.name+' external demo'} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" onLoad={this.onLoad}/></div>}</div>}
}
