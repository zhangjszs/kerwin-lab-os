import {LanguageContext,translate} from '../core/i18n';
import {APP_VERSION} from '../core/version';
import React from 'react';
import type {AppContext} from '../core/contracts';
import {executeCommand} from '../core/commands';
interface State{input:string;lines:{command:string;output:string}[];history:string[];cursor:number|null;draft:string;}
export default class Terminal extends React.Component<AppContext,State>{
 static contextType=LanguageContext;
 declare context:React.ContextType<typeof LanguageContext>;
 state:State={input:'',lines:[],history:[],cursor:null,draft:''};
 private run=(e:React.FormEvent)=>{
   e.preventDefault();const input=this.state.input.trim();if(!input)return;
   const result=executeCommand(input);
   this.setState(s=>({input:'',lines:result.clear?[]:[...s.lines,{command:input,output:result.text}].slice(-100),history:[...s.history,input].slice(-100),cursor:null,draft:''}));
   if(result.open)this.props.openApp(result.open);
   if(result.theme)this.props.setTheme(result.theme);
   if(result.wallpaper)this.props.setWallpaper(result.wallpaper);
 };
 private historyKey=(e:React.KeyboardEvent<HTMLInputElement>)=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
   if(!this.state.history.length)return;
   e.preventDefault();
   this.setState(s=>{
     const n=s.history.length,index=s.cursor??n;
     const next=e.key==='ArrowUp'?Math.max(0,index-1):Math.min(n,index+1);
     const draft=s.cursor===null?s.input:s.draft;
     return {input:next===n?draft:s.history[next],cursor:next===n?null:next,draft};
   });
 };
 render(){const t=(text:string)=>translate(this.context.language,text);return <div className="terminal"><p className="term-muted">Kerwin Lab OS {APP_VERSION} — {this.context.language==='en'?'workspace terminal':'工作台终端'}</p><p className="term-muted">{this.context.language==='en'?<>Type <b>help</b> for supported commands. Use ↑ / ↓ for session history. This is not a real shell.</>:<>输入 <b>help</b> 查看支持的命令。使用 ↑ / ↓ 查看会话历史。这不是真实的 Shell。</>}</p>{this.state.lines.map((line,i)=><div key={i}><p><span className="prompt">guest@kerwin-lab</span>:<span className="term-path">~</span>$ {line.command}</p><p className="term-output">{line.output}</p></div>)}<form onSubmit={this.run}><label htmlFor="terminal-input"><span className="prompt">guest@kerwin-lab</span>:<span className="term-path">~</span>$</label><input id="terminal-input" autoComplete="off" spellCheck={false} value={this.state.input} onKeyDown={this.historyKey} onChange={e=>this.setState({input:e.target.value,cursor:null,draft:''})} aria-label={t("Terminal command")}/></form></div>}
}
