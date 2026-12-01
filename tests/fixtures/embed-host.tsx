import React from 'react';
import {createRoot} from 'react-dom/client';
import {EmbeddedFrame} from '../../src/adapters/EmbeddedFrame';
import type {Theme} from '../../src/core/contracts';

// Test-only direct renderer invocation bypasses the registry to exercise the final guard.
const appURL=new URL(new URLSearchParams(location.search).has('same-origin')?location.origin+'/same-origin-target':'https://app.lab-os.test/experiment?embed=os');
function Fixture(){
 const [open,setOpen]=React.useState(true),[theme,setTheme]=React.useState<Theme>('light'),[visible,setVisible]=React.useState(true),[active,setActive]=React.useState(true),[messages,setMessages]=React.useState(0);
 React.useEffect(()=>{
  const count=(event:MessageEvent)=>{if(event.data?.type==='APP_READY')setMessages(n=>n+1)};
  window.addEventListener('message',count);return()=>window.removeEventListener('message',count);
 },[]);
 return <>
  <button onClick={()=>setTheme(t=>t==='light'?'dark':'light')}>Toggle theme</button>
  <button onClick={()=>setVisible(v=>!v)}>Toggle visibility</button>
  <button onClick={()=>setActive(v=>!v)}>Toggle focus</button>
  <button onClick={()=>setOpen(false)}>Close window</button>
  <button onClick={()=>setOpen(true)}>Launch window</button>
  <output id="received-count">{messages}</output>
  {open&&<EmbeddedFrame url={appURL} name="Fixture experiment" standalone="https://app.lab-os.test/" theme={theme} visible={visible} active={active} onExit={()=>setOpen(false)} renderFallback={retry=><section id="fallback"><p>Handshake unconfirmed</p><button onClick={retry}>Retry fixture</button><a href="https://app.lab-os.test/" target="_blank" rel="noopener noreferrer">Standalone fixture</a></section>}/>}
  <iframe id="sibling" title="Sibling fixture" src="https://app.lab-os.test/sibling?embed=os" sandbox="allow-scripts allow-same-origin"/>
  <iframe id="foreign" title="Foreign fixture" src="https://foreign.lab-os.test/sibling?embed=os" sandbox="allow-scripts allow-same-origin"/>
 </>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
