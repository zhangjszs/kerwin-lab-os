import {LanguageContext,translate} from './i18n';
import React from 'react';
import type {AppContext,AppDefinition} from './contracts';
import {Icon} from '../design-system/Icon';
const nativeLoaders:Record<string,()=>Promise<{default:React.ComponentType<AppContext>}>>={workbench:()=>import('../apps/Workbench'),explorer:()=>import('../apps/Explorer'),notebook:()=>import('../apps/Notebook'),terminal:()=>import('../apps/Terminal'),settings:()=>import('../apps/Settings'),graph:()=>import('../apps/KnowledgeGraph'),mission:()=>import('../apps/MissionControl'),journey:()=>import('../apps/Journey'),files:()=>import('../apps/Files'),assistant:()=>import('../apps/LabAssistant'),playground:()=>import('../apps/Playground'),engineeringlab:()=>import('../apps/EngineeringLab'),perception:()=>import('../apps/PerceptionLab'),huatlab:()=>import('../apps/HuatLab'),contacts:()=>import('../apps/Utilities').then(m=>({default:m.Contacts})),calculator:()=>import('../apps/Utilities').then(m=>({default:m.Calculator})),texteditor:()=>import('../apps/Utilities').then(m=>({default:m.TextEditor})),systemmonitor:()=>import('../apps/SystemTools').then(m=>({default:m.SystemMonitor})),clocks:()=>import('../apps/SystemTools').then(m=>({default:m.Clocks})),imageviewer:()=>import('../apps/MediaTools').then(m=>({default:m.ImageViewer})),documentviewer:()=>import('../apps/MediaTools').then(m=>({default:m.DocumentViewer})),softwarecenter:()=>import('../apps/SystemTools').then(m=>({default:m.SoftwareCenter})),notifications:()=>import('../apps/SystemTools').then(m=>({default:m.Notifications})),engineeringcalc:()=>import('../apps/EngineeringCalculator').then(m=>({default:m.EngineeringCalculator})),codeeditor:()=>import('../apps/MediaTools').then(m=>({default:m.CodeEditor}))};
type Props=AppContext&{app:AppDefinition;onInitialLoadSettled?:(id:string)=>void};
// Native apps consume AppContext; project/embed adapters additionally require app metadata.
type RuntimeComponent=React.ComponentType<AppContext>|React.ComponentType<AppContext&{app:AppDefinition}>;
type State={Component:RuntimeComponent|null;failed:boolean};
export class AppRuntime extends React.Component<Props,State>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
  state:State={Component:null,failed:false};
  private mounted=false;
  private loadStarted=false;
  componentDidMount(){this.mounted=true;this.startLoad();}
  componentDidUpdate(prev:Props){if(!prev.visible&&this.props.visible)this.startLoad();}
  private startLoad(){
    const {app,visible}=this.props;
    // Saved native window records are cheap; start their app on first visibility.
    // Hiding a running app does not unmount it. Project/embed lifecycles stay unchanged.
    if(this.loadStarted||(app.mode==='native'&&!visible))return;
    this.loadStarted=true;
    const loader=app.mode==='embed'?()=>import('../adapters/EmbedApp'):app.mode==='project'?()=>import('../apps/ProjectApp'):nativeLoaders[app.id];
    const settled=()=>this.props.onInitialLoadSettled?.(app.id);
    if(!loader){this.setState({failed:true},settled);return}
    loader().then(m=>{if(this.mounted)this.setState({Component:m.default},settled)})
      .catch(()=>{if(this.mounted)this.setState({failed:true},settled)});
  }
  componentWillUnmount(){this.mounted=false;}
  componentDidCatch(error:Error,info:React.ErrorInfo){
   if(import.meta.env.DEV)console.error('Application render failed:',this.props.app.id,error,info.componentStack);
   this.setState({failed:true});
  }
  render(){const t=(text:string)=>translate(this.context.language,text);const C=this.state.Component;if(this.state.failed)return <div className="empty"><Icon name="info"/> {t('Application could not be loaded. Close and reopen this window.')}{this.props.app.url&&<a href={this.props.app.url} target="_blank" rel="noopener noreferrer">{t('Open standalone')}</a>}</div>;return C?<C {...this.props}/>:<div className="empty"><div className="spinner"/>{t('Loading application…')}</div>}
}
