import {LanguageContext,translate} from './i18n';
import React from 'react';
import type {AppContext,AppDefinition} from './contracts';
import {Icon} from '../design-system/Icon';
const nativeLoaders:Record<string,()=>Promise<{default:React.ComponentType<AppContext>}>>={workbench:()=>import('../apps/Workbench'),explorer:()=>import('../apps/Explorer'),notebook:()=>import('../apps/Notebook'),terminal:()=>import('../apps/Terminal'),settings:()=>import('../apps/Settings'),graph:()=>import('../apps/KnowledgeGraph'),mission:()=>import('../apps/MissionControl'),journey:()=>import('../apps/Journey'),files:()=>import('../apps/Files'),assistant:()=>import('../apps/LabAssistant')};
type Props=AppContext&{app:AppDefinition;onInitialLoadSettled?:(id:string)=>void};
export class AppRuntime extends React.Component<Props,{Component:React.ComponentType<any>|null;failed:boolean}>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
  state={Component:null as React.ComponentType<any>|null,failed:false};private mounted=false;
  componentDidMount(){this.mounted=true;const loader=this.props.app.mode==='embed'?()=>import('../adapters/EmbedApp'):this.props.app.mode==='project'?()=>import('../apps/ProjectApp'):nativeLoaders[this.props.app.id];const settled=()=>this.props.onInitialLoadSettled?.(this.props.app.id);if(!loader){this.setState({failed:true},settled);return}loader().then(m=>{if(this.mounted)this.setState({Component:m.default},settled)}).catch(()=>{if(this.mounted)this.setState({failed:true},settled)});}
  componentWillUnmount(){this.mounted=false;}
  componentDidCatch(){this.setState({failed:true});}
  render(){const t=(text:string)=>translate(this.context.language,text);const C=this.state.Component;if(this.state.failed)return <div className="empty"><Icon name="info"/> {t('Application could not be loaded. Close and reopen this window.')}{this.props.app.url&&<a href={this.props.app.url} target="_blank" rel="noopener noreferrer">{t('Open standalone')}</a>}</div>;return C?<C {...this.props}/>:<div className="empty"><div className="spinner"/>{t('Loading application…')}</div>}
}
