import React from 'react';
import {useLanguage} from '../core/i18n';
import './utilities.css';
import './desktop-tools.css';

const rasterTypes=new Set(['image/png','image/jpeg','image/webp','image/gif','image/bmp','image/avif']);
const MAX_IMAGE=12*1024*1024,MAX_PDF=30*1024*1024,MAX_CODE=200000;
export function ImageViewer(){
 const {t}=useLanguage();const [file,setFile]=React.useState<File|null>(null),[src,setSrc]=React.useState(''),[error,setError]=React.useState(false),[zoom,setZoom]=React.useState(100),[rotation,setRotation]=React.useState(0),[size,setSize]=React.useState('');
 React.useEffect(()=>{
  setSrc('');setError(false);setSize('');setZoom(100);setRotation(0);
  if(!file)return;if(!rasterTypes.has(file.type)||file.size>MAX_IMAGE||file.size===0){setError(true);return}
  const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==='string')setSrc(reader.result);else setError(true)};reader.onerror=()=>setError(true);reader.readAsDataURL(file);
  return()=>{reader.onload=null;reader.onerror=null;if(reader.readyState===FileReader.LOADING)reader.abort()};
 },[file]);
 return <div className="utility-app"><h2>{t('Image Viewer')}</h2><p className="muted">{t('Local raster images only (up to 12 MiB). Files are not uploaded.')}</p><label className="utility-field">{t('Choose image')}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
 {error&&<p role="alert">{t('File could not be opened.')}</p>}{src&&!error&&<><div className="utility-actions"><button className="quiet" onClick={()=>setRotation(r=>(r+270)%360)}>{t('Rotate left')}</button><button className="quiet" onClick={()=>setRotation(r=>(r+90)%360)}>{t('Rotate right')}</button><button className="quiet" onClick={()=>{setZoom(100);setRotation(0)}}>{t('Reset')}</button></div><label className="utility-field">{t('Zoom')} · {zoom}%<input type="range" min={25} max={300} step={25} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><div className="image-viewport"><img src={src} alt={file?.name??''} style={{transform:'scale('+zoom/100+') rotate('+rotation+'deg)'}} onLoad={e=>setSize(e.currentTarget.naturalWidth+' × '+e.currentTarget.naturalHeight)} onError={()=>setError(true)}/></div><p className="muted">{file?.name} · {size}</p></>}</div>;
}

export function DocumentViewer(){
 const {t}=useLanguage();const [file,setFile]=React.useState<File|null>(null),[url,setUrl]=React.useState(''),[error,setError]=React.useState(false);
 React.useEffect(()=>{
  setUrl('');setError(false);if(!file)return;
  let disposed=false,objectUrl='';
  if(file.size===0||file.size>MAX_PDF){setError(true);return}
  void file.slice(0,8).text().then(header=>{if(disposed)return;if(!header.startsWith('%PDF-')){setError(true);return}objectUrl=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));setUrl(objectUrl)}).catch(()=>{if(!disposed)setError(true)});
  return()=>{disposed=true;if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[file]);
 return <div className="utility-app"><h2>{t('Document Viewer')}</h2><p className="muted">{t('Select a local PDF (up to 30 MiB). Open it in the browser PDF viewer; inline frames stay disabled.')}</p><label className="utility-field">{t('Choose PDF')}<input type="file" accept=".pdf,application/pdf" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>{error&&<p role="alert">{t('File could not be opened.')}</p>}{url&&file&&<section className="tool-panel"><h3>{file.name}</h3><p className="muted">{(file.size/1048576).toFixed(2)} MiB · PDF</p><div className="utility-actions"><a className="primary" href={url} target="_blank" rel="noopener noreferrer">{t('Open PDF in browser')}</a><a className="quiet" href={url} download={file.name}>{t('Download PDF')}</a></div></section>}</div>;
}

const languageModes=['Plain text','JavaScript / TypeScript','Python','C++','JSON'] as const;
type Mode=typeof languageModes[number];
// Deliberately lightweight token coloring. Text is escaped by React; never execute source.
const tokenPattern=/(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|var|function|return|class|if|else|for|while|import|from|def|async|await|true|false|null|None|True|False|int|double|float|void|auto|struct|namespace|include|public|private|export|new|throw|try|catch)\b|\b\d+(?:\.\d+)?\b)/g;
function colorize(text:string,mode:Mode){
 if(mode==='Plain text')return text;
 const pieces:React.ReactNode[]=[];let cursor=0;
 for(const match of text.matchAll(tokenPattern)){
  const index=match.index??0;const value=match[0];if(index>cursor)pieces.push(text.slice(cursor,index));
  const kind=value.startsWith('//')||value.startsWith('#')?'comment':value.startsWith('"')||value.startsWith("'")?'string':/^\d/.test(value)?'number':'keyword';
  pieces.push(<span key={index} data-token={kind}>{value}</span>);cursor=index+value.length;
 }
 pieces.push(text.slice(cursor));return pieces;
}
const CODE_DRAFT='lab-os-code-draft-v1';
function initialCode(){try{return (localStorage.getItem(CODE_DRAFT)??'').slice(0,MAX_CODE)}catch{return ''}}
export function CodeEditor(){
 const {t}=useLanguage();const [code,setCode]=React.useState(initialCode),[mode,setMode]=React.useState<Mode>('JavaScript / TypeScript'),[file,setFile]=React.useState<File|null>(null),[status,setStatus]=React.useState<'idle'|'saved'|'failed'|'fileerror'>('idle'),[preview,setPreview]=React.useState(true);
 React.useEffect(()=>{if(!file)return;let disposed=false;if(file.size>MAX_CODE*4){setStatus('fileerror');return}
  void file.text().then(text=>{if(disposed)return;if(text.length>MAX_CODE||text.includes('\0'))setStatus('fileerror');else{setCode(text);setStatus('idle')}}).catch(()=>{if(!disposed)setStatus('fileerror')});return()=>{disposed=true};
 },[file]);
 function save(){try{localStorage.setItem(CODE_DRAFT,code);setStatus('saved')}catch{setStatus('failed')}}
 function download(){const extension=mode==='Python'?'py':mode==='C++'?'cpp':mode==='JSON'?'json':mode==='Plain text'?'txt':'ts';const url=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='lab-code.'+extension;document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <div className="utility-app code-editor"><h2>{t('Code Editor')}</h2><p className="muted">{t('Local source editing and token coloring; no code execution or upload.')}</p><label className="utility-field">{t('Choose source file')}<input type="file" accept=".txt,.js,.ts,.tsx,.jsx,.py,.cpp,.h,.hpp,.json,.md,text/plain" onChange={e=>setFile(e.target.files?.[0]??null)}/></label><label className="utility-field">{t('Language')}<select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{languageModes.map(m=><option key={m} value={m}>{t(m)}</option>)}</select></label><div className="utility-actions"><button className="primary" onClick={save}>{t('Save draft')}</button><button className="quiet" onClick={download}>{t('Download text')}</button><button className="quiet" aria-pressed={preview} onClick={()=>setPreview(v=>!v)}>{t('Syntax preview')}</button></div>
 <label className="utility-field editor-field">{t('Source code')}<textarea value={code} maxLength={MAX_CODE} spellCheck={false} onChange={e=>{setCode(e.target.value);setStatus('idle')}}/></label>{preview&&<pre className="code-preview" aria-label={t('Syntax preview')}>{colorize(code,mode)}</pre>}<footer className="utility-editor-footer"><span role="status">{status==='saved'?t('Draft saved in this browser.'):status==='failed'?t('Draft could not be saved.'):status==='fileerror'?t('File could not be opened.'):''}</span><small>{code.length.toLocaleString()} / {MAX_CODE.toLocaleString()}</small></footer></div>;
}
