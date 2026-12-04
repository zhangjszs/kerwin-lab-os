import React from 'react';
import {useLanguage} from '../core/i18n';
import {languageModes,tokenizeCode,type CodeMode} from '../core/code-preview';
import './utilities.css';
import './desktop-tools.css';

const rasterTypes=new Set(['image/png','image/jpeg','image/webp','image/gif','image/bmp','image/avif']);
const MAX_IMAGE=12*1024*1024,MAX_PDF=30*1024*1024,MAX_CODE=200000;
export function ImageViewer(){
 const {t}=useLanguage();
 const [file,setFile]=React.useState<File|null>(null),[image,setImage]=React.useState<{file:File;width:number;height:number}|null>(null);
 const [error,setError]=React.useState(false),[zoom,setZoom]=React.useState(100),[rotation,setRotation]=React.useState(0);
 const [view,setView]=React.useState({width:0,height:0});
 const viewport=React.useRef<HTMLDivElement>(null),canvas=React.useRef<HTMLCanvasElement>(null);
 const decoded=React.useRef<{file:File;bitmap:ImageBitmap}|null>(null);
 const size=image?.file===file?image:null;
 React.useEffect(()=>{
  setImage(null);setError(false);setZoom(100);setRotation(0);
  if(!file)return;
  if(!rasterTypes.has(file.type)||file.size>MAX_IMAGE||file.size===0||typeof createImageBitmap!=='function'){setError(true);return}
  let disposed=false;
  // The production img-src policy intentionally does not allow blob: URLs.
  // Decode the File directly; never create a base64 string or perform a URL load.
  void createImageBitmap(file).then(bitmap=>{
   if(disposed){bitmap.close();return}
   decoded.current={file,bitmap};
   setImage({file,width:bitmap.width,height:bitmap.height});
  }).catch(()=>{if(!disposed)setError(true)});
  return()=>{
   disposed=true;
   if(decoded.current?.file===file){decoded.current.bitmap.close();decoded.current=null}
  };
 },[file]);
 React.useLayoutEffect(()=>{
  const element=canvas.current;
  const pending=decoded.current;
  if(!size||!element||!pending||pending.file!==size.file)return;
  const {bitmap}=pending;
  decoded.current=null;
  try{
   // Bound the preview backing store; keep the original dimensions for layout and display.
   const scale=Math.min(1,4096/Math.max(size.width,size.height));
   element.width=Math.max(1,Math.round(size.width*scale));
   element.height=Math.max(1,Math.round(size.height*scale));
   const ctx=element.getContext('2d');
   if(!ctx)throw Error('Canvas unavailable');
   ctx.drawImage(bitmap,0,0,element.width,element.height);
  }catch{setError(true)}finally{bitmap.close()}
  return()=>{element.width=0;element.height=0};
 },[size]);
 React.useLayoutEffect(()=>{
  const element=viewport.current;
  if(!size||error||!element)return;
  const measure=()=>{
   const width=element.offsetWidth,height=element.offsetHeight;
   setView(old=>old.width===width&&old.height===height?old:{width,height});
  };
  measure();
  if(typeof ResizeObserver==='undefined'){
   window.addEventListener('resize',measure);
   return()=>window.removeEventListener('resize',measure);
  }
  const observer=new ResizeObserver(measure);
  observer.observe(element,{box:'border-box'});
  return()=>observer.disconnect();
 },[size,error]);
 const sideways=rotation%180!==0;
 const naturalWidth=(sideways?size?.height:size?.width)??0,naturalHeight=(sideways?size?.width:size?.height)??0;
 // Fit at 100%, leave room for the border, and reserve the rotated footprint in scroll layout.
 const fit=naturalWidth&&naturalHeight?Math.min(1,Math.max(1,view.width-24)/naturalWidth,Math.max(1,view.height-24)/naturalHeight):1;
 const width=(size?.width??0)*fit*zoom/100,height=(size?.height??0)*fit*zoom/100;
 return <div className="utility-app"><h2>{t('Image Viewer')}</h2><p className="muted">{t('Local raster images only (up to 12 MiB). Files are not uploaded.')}</p><label className="utility-field">{t('Choose image')}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
 {error&&<p role="alert">{t('File could not be opened.')}</p>}
 {size&&!error&&<><div className="utility-actions"><button className="quiet" onClick={()=>setRotation(r=>(r+270)%360)}>{t('Rotate left')}</button><button className="quiet" onClick={()=>setRotation(r=>(r+90)%360)}>{t('Rotate right')}</button><button className="quiet" onClick={()=>{setZoom(100);setRotation(0)}}>{t('Reset')}</button></div>
 <label className="utility-field">{t('Zoom')} · {zoom}%<input type="range" min={25} max={300} step={25} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label>
 <div className="image-viewport" ref={viewport}><div className="image-stage" style={{width:sideways?height:width,height:sideways?width:height}}>
 <canvas ref={canvas} role="img" aria-label={size.file.name} style={{width,height,transform:'translate(-50%, -50%) rotate('+rotation+'deg)'}}/>
 </div></div><p className="muted">{size.file.name} · {size.width} × {size.height}</p></>}</div>;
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

// Render only escaped React text and token spans. The lexer never executes code.
function colorize(text:string,mode:CodeMode){
 const tokens=tokenizeCode(text,mode);
 if(!tokens.length)return text;
 const pieces:React.ReactNode[]=[];let cursor=0;
 for(const {offset,value,kind} of tokens){
  if(offset>cursor)pieces.push(text.slice(cursor,offset));
  pieces.push(<span key={offset} data-token={kind}>{value}</span>);cursor=offset+value.length;
 }
 pieces.push(text.slice(cursor));return pieces;
}
const CODE_DRAFT='lab-os-code-draft-v1';
function initialCode(){try{return (localStorage.getItem(CODE_DRAFT)??'').slice(0,MAX_CODE)}catch{return ''}}
export function CodeEditor(){
 const {t}=useLanguage();const [code,setCode]=React.useState(initialCode),[mode,setMode]=React.useState<CodeMode>('JavaScript / TypeScript'),[file,setFile]=React.useState<File|null>(null),[status,setStatus]=React.useState<'idle'|'saved'|'failed'|'fileerror'>('idle'),[preview,setPreview]=React.useState(true);
 const deferredCode=React.useDeferredValue(code);
 const highlighted=React.useMemo(()=>preview?colorize(deferredCode,mode):null,[deferredCode,mode,preview]);
 React.useEffect(()=>{if(!file)return;let disposed=false;if(file.size>MAX_CODE*4){setStatus('fileerror');return}
  void file.text().then(text=>{if(disposed)return;if(text.length>MAX_CODE||text.includes('\0'))setStatus('fileerror');else{setCode(text);setStatus('idle')}}).catch(()=>{if(!disposed)setStatus('fileerror')});return()=>{disposed=true};
 },[file]);
 function save(){try{localStorage.setItem(CODE_DRAFT,code);setStatus('saved')}catch{setStatus('failed')}}
 function download(){const extension=mode==='Python'?'py':mode==='C++'?'cpp':mode==='JSON'?'json':mode==='Plain text'?'txt':'ts';const url=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='lab-code.'+extension;document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <div className="utility-app code-editor"><h2>{t('Code Editor')}</h2><p className="muted">{t('Local source editing and token coloring; no code execution or upload.')}</p><label className="utility-field">{t('Choose source file')}<input type="file" accept=".txt,.js,.ts,.tsx,.jsx,.py,.cpp,.h,.hpp,.json,.md,text/plain" onChange={e=>setFile(e.target.files?.[0]??null)}/></label><label className="utility-field">{t('Language')}<select value={mode} onChange={e=>setMode(e.target.value as CodeMode)}>{languageModes.map(m=><option key={m} value={m}>{t(m)}</option>)}</select></label><div className="utility-actions"><button className="primary" onClick={save}>{t('Save draft')}</button><button className="quiet" onClick={download}>{t('Download text')}</button><button className="quiet" aria-pressed={preview} onClick={()=>setPreview(v=>!v)}>{t('Syntax preview')}</button></div>
 <label className="utility-field editor-field">{t('Source code')}<textarea value={code} maxLength={MAX_CODE} spellCheck={false} onChange={e=>{setCode(e.target.value);setStatus('idle')}}/></label>{preview&&<pre className="code-preview" aria-label={t('Syntax preview')}>{highlighted}</pre>}<footer className="utility-editor-footer"><span role="status">{status==='saved'?t('Draft saved in this browser.'):status==='failed'?t('Draft could not be saved.'):status==='fileerror'?t('File could not be opened.'):''}</span><small>{code.length.toLocaleString()} / {MAX_CODE.toLocaleString()}</small></footer></div>;
}
