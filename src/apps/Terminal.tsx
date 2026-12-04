import {LanguageContext,translate} from '../core/i18n';
import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext} from '../core/contracts';
import {executeCommand} from '../core/commands';
import {readBundledNote} from '../services/virtualPreview';
interface State{input:string;lines:{command:string;output:string;cwd:string}[];history:string[];cursor:number|null;draft:string;cwd:string;busy:boolean;}
export default class Terminal extends React.Component<AppContext,State>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
 state:State={input:'',lines:[],history:[],cursor:null,draft:'',cwd:'/',busy:false};
 private mounted=true;
 private outputRef=React.createRef<HTMLDivElement>();
 componentDidMount(){this.mounted=true}
 componentDidUpdate(_props:AppContext,previous:State){
   const output=this.outputRef.current;
   if(output&&this.state.lines!==previous.lines)output.scrollTop=output.scrollHeight;
 }
 componentWillUnmount(){this.mounted=false}
 private run=async(e:React.FormEvent)=>{
   e.preventDefault();const input=this.state.input.trim(),cwd=this.state.cwd;if(!input||this.state.busy)return;
   const result=executeCommand(input,cwd);
   let output=result.text;
   if(result.readNote){
    this.setState({busy:true});
    try{output=await readBundledNote(result.readNote,this.context.language)}catch{output=translate(this.context.language,'Bundled note unavailable.')}
    if(!this.mounted)return;
   }
   this.setState(s=>({input:'',lines:result.clear?[]:[...s.lines,{command:input,output,cwd}].slice(-100),history:[...s.history,input].slice(-100),cursor:null,draft:'',cwd:result.cwd??s.cwd,busy:false}));
   if(result.content)this.props.openContent(result.content.app,result.content.id);
   if(result.open)this.props.openApp(result.open);
   if(result.theme)this.props.setTheme(result.theme);
   if(result.wallpaper)this.props.setWallpaper(result.wallpaper);
 };
 private historyKey=(e:React.KeyboardEvent<HTMLInputElement>)=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
   if(this.state.busy){e.preventDefault();return}
   if(!this.state.history.length)return;
   e.preventDefault();
   this.setState(s=>{
     const n=s.history.length,index=s.cursor??n;
     const next=e.key==='ArrowUp'?Math.max(0,index-1):Math.min(n,index+1);
     const draft=s.cursor===null?s.input:s.draft;
     return {input:next===n?draft:s.history[next],cursor:next===n?null:next,draft};
   });
 };
 render(){const t=(text:string)=>translate(this.context.language,text);return <div className="terminal" ref={this.outputRef} style={{height:'100%',overflowY:'auto'}}><p className="term-muted">Kerwin Lab OS {APP_VERSION} — {t('workspace terminal')}</p><p className="term-muted">{t('Type help for supported commands. Use ↑ / ↓ for session history. This is not a real shell.')}</p>{this.state.lines.map((line,i)=><div key={i}><p><span className="prompt">guest@kerwin-lab</span>:<span className="term-path">{line.cwd}</span>$ {line.command}</p><p className="term-output">{line.output}</p></div>)}<form onSubmit={this.run}><label htmlFor="terminal-input"><span className="prompt">guest@kerwin-lab</span>:<span className="term-path">{this.state.cwd}</span>$</label><input id="terminal-input" readOnly={this.state.busy} aria-busy={this.state.busy} autoComplete="off" spellCheck={false} value={this.state.input} onKeyDown={this.historyKey} onChange={e=>this.setState({input:e.target.value,cursor:null,draft:''})} aria-label={t("Terminal command")}/></form></div>}
}
