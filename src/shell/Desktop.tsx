import {readPerceptionLink,writePerceptionParams,type PerceptionLink,type PerceptionSelection} from '../core/perception-link';
import {PID_PRESET_PARAM} from '../core/pid-share';
import {LanguageSelect} from '../design-system/LanguageSelect';
import {LanguageContext,readLanguagePreference,resolveLanguage,loadLanguage,saveLanguage,translate,type Language,type LanguagePreference} from '../core/i18n';
import React from 'react';
import {apps,appById} from '../registry/apps';
import {isContentApp,validContent,readContentId,contentParam} from '../registry/lab';
import type {ContentAppId} from '../core/contracts';
import type {Bounds,DesktopState,Theme,Viewport,WindowRecord,WallpaperChoice,ProjectSelection,WorkspaceId,SnapSide,DesktopEvent,DesktopEventKind} from '../core/contracts';
import {initialDesktop,openWindow,focusWindow,minimizeWindow,closeWindow,toggleMaximize,updateBounds,fitDesktop,WORKSPACES,currentWorkspace,workspaceOf,switchWorkspace,moveWindow,relocateWindow,snapWindow,effectiveBounds,resizeBounds,cycleWindow,type ResizeEdge} from '../core/windows';
import {AppRuntime} from '../core/runtime';
import {Icon} from '../design-system/Icon';
import {AppIcon} from '../design-system/AppIcon';
import {Wallpaper} from './Wallpaper';
import {BootScreen} from './BootScreen';
import {shouldShowBoot,type BootStyle} from '../core/boot';
import {readBootPreferences,hasSeenBoot,markBootSeen} from '../services/bootPreferences';
import {Launcher} from './Launcher';
import {Overview} from './Overview';
import {WorkspaceQuickSwitch} from './WorkspaceQuickSwitch';
import type {WorkspaceNames} from '../core/workspace-names';
import type {ContentSelections} from '../core/layout';
import {Calendar} from './Calendar';
import {DesktopMenu,type MenuItem} from './DesktopMenu';
import {readWallpaper,saveWallpaper,readRememberLayout,saveRememberLayout,readSession,saveSession,readDockPins,saveDockPins,readWorkspaceNames,saveWorkspaceNames} from '../services/preferences';
interface State{perceptionSelection?:PerceptionSelection;workspaceNames:WorkspaceNames;bootVisible:boolean;bootStyle:BootStyle;bootDesktopReady:boolean;bootAppPending:string|null;language:Language;preference:LanguagePreference;languageLoading:boolean;languageError:boolean;desktop:DesktopState;theme:Theme;launcher:boolean;clock:Date;mobile:boolean;quickSettings:boolean;wallpaper:WallpaperChoice;rememberLayout:boolean;selections:ContentSelections;overview:boolean;calendar:boolean;menu?:{x:number;y:number;id?:string};pins:string[];events:DesktopEvent[];eventSequence:number;snapPreview?:'left'|'right'|'max';}
export class Desktop extends React.Component<{},State>{
  private area:HTMLDivElement|null=null;private interval:number|undefined;private observer:ResizeObserver|undefined;private endDrag:((discard?:boolean)=>void)|undefined;private restoreFocus:string|null=null;private projectRequest=0;private perceptionRequest=0;
  private initialBootPreferences=readBootPreferences();
  state:State={workspaceNames:readWorkspaceNames(),bootVisible:shouldShowBoot(this.initialBootPreferences,hasSeenBoot(),window.matchMedia('(prefers-reduced-motion: reduce)').matches),bootStyle:this.initialBootPreferences.style,bootDesktopReady:false,bootAppPending:null,language:'en',preference:readLanguagePreference(),languageLoading:false,languageError:false,desktop:initialDesktop,selections:{},theme:this.readTheme(),launcher:false,clock:new Date(),mobile:window.innerWidth<=700,quickSettings:false,wallpaper:readWallpaper(),rememberLayout:readRememberLayout(),overview:false,calendar:false,events:[],eventSequence:0,pins:readDockPins(apps.filter(a=>a.dock).map(a=>a.id),new Set(apps.map(a=>a.id)))};
  private readTheme():Theme{try{return localStorage.getItem('lab-os-theme')==='dark'?'dark':'light'}catch{return 'light'}}
  private viewport=():Viewport=>({width:this.area?.clientWidth??window.innerWidth,height:this.area?.clientHeight??window.innerHeight});
  componentDidMount(){
    document.documentElement.lang=this.state.language;void this.applyLanguage(this.state.preference,false);window.addEventListener('languagechange',this.systemLanguageChanged);
    const params=new URLSearchParams(location.search),requested=params.get('open'),content=readContentId(requested,params);
    const allowed=new Set(apps.filter(a=>a.mode!=='external').map(a=>a.id));
    const restored=this.state.rememberLayout?readSession(allowed,this.state.mobile?{width:8192,height:8192}:this.viewport()):null;
    const app=requested?appById(requested):undefined;
    let desktop=restored?.desktop??initialDesktop;
    const selections:ContentSelections={};
    for(const [id,value] of Object.entries(restored?.content??{})){
      if(isContentApp(id)&&validContent(id,value))selections[id]={id:value,request:++this.projectRequest};
    }
    if(isContentApp(requested)&&params.has(contentParam[requested])){
      if(content)selections[requested]={id:content,request:++this.projectRequest};
      else delete selections[requested];
    }
    if(app&&app.mode!=='external')desktop=openWindow(desktop,app,this.viewport());
    else if(!restored||!restored.desktop.windows.length)desktop=openWindow(desktop,appById('workbench')!,this.viewport());
    this.setState({desktop,selections,perceptionSelection:this.readPerceptionSelection(params),bootDesktopReady:true,bootAppPending:this.state.bootVisible?desktop.active:null},()=>{if(desktop.active&&!this.state.bootVisible)this.focusFrame(desktop.active)});
    this.interval=window.setInterval(()=>this.setState({clock:new Date()}),30000);window.addEventListener('resize',this.resize);window.addEventListener('popstate',this.onPop);document.addEventListener('keydown',this.onKey);if('ResizeObserver' in window&&this.area){this.observer=new ResizeObserver(this.resize);this.observer.observe(this.area);}}
  componentDidUpdate(_props:{},prev:State){
    const {desktop,selections}=this.state;
    const contentChanged=prev.selections!==selections&&desktop.windows.some(({appId})=>isContentApp(appId)&&selections[appId]?.id!==prev.selections[appId]?.id);
    if((prev.desktop!==desktop||contentChanged)&&!document.body.classList.contains('dragging'))this.persistLayout();
    if(this.state.bootVisible&&this.state.bootDesktopReady&&!this.state.languageLoading&&!this.state.bootAppPending)this.finishBoot();
  }
  private finishBoot=()=>{markBootSeen();this.setState({bootVisible:false,bootAppPending:null},()=>{if(this.state.desktop.active)this.focusFrame(this.state.desktop.active)})};
  private initialAppSettled=(id:string)=>{if(this.state.bootVisible&&this.state.bootAppPending===id)this.setState({bootAppPending:null})};
  private persistLayout=()=>{if(this.state.rememberLayout&&!this.state.mobile)saveSession(this.state.desktop,this.state.selections)};
  componentWillUnmount(){this.languageRequest++;window.removeEventListener('languagechange',this.systemLanguageChanged);window.clearInterval(this.interval);window.removeEventListener('resize',this.resize);window.removeEventListener('popstate',this.onPop);document.removeEventListener('keydown',this.onKey);this.observer?.disconnect();this.endDrag?.(true);document.body.classList.remove("dragging");}
  private resize=()=>this.setState(s=>{const mobile=window.innerWidth<=700;const desktop=mobile?s.desktop:fitDesktop(s.desktop,this.viewport());return mobile===s.mobile&&desktop===s.desktop?null:{desktop,mobile}});
  private readPerceptionSelection=(params:URLSearchParams)=>{const link=readPerceptionLink(params);return link?{link,request:++this.perceptionRequest}:undefined;};
  private route=(id:string|null,push=false)=>{
    const u=new URL(location.href),fromPerception=!!readPerceptionLink(u.searchParams);
    for(const key of Object.values(contentParam))u.searchParams.delete(key);
    if(id)u.searchParams.set('open',id);else u.searchParams.delete('open');
    if(isContentApp(id)){const selected=this.state.selections[id];if(selected)u.searchParams.set(contentParam[id],selected.id)}
    if(id!=='playground'||u.searchParams.get('experiment')!=='pid')u.searchParams.delete(PID_PRESET_PARAM);
    writePerceptionParams(u.searchParams,id==='perception'?this.state.perceptionSelection?.link:undefined);
    if(u.href===location.href)return;
    if(push||(fromPerception&&id!=='perception'))history.pushState(null,'',u.href);
    else history.replaceState(null,'',u.href);
  };
  private onPop=()=>{
    const params=new URLSearchParams(location.search),id=params.get('open'),content=readContentId(id,params);
    this.setState({perceptionSelection:this.readPerceptionSelection(params)});
    if(id&&appById(id))this.openApp(id,false,content?{id:content,request:++this.projectRequest}:null);
    else if(!id)this.openApp('workbench',false);
  };
  private openPerceptionLesson=(link:PerceptionLink)=>{
    this.setState({perceptionSelection:{link,request:++this.perceptionRequest}},()=>this.route('perception',true));
  };
  private onKey=(e:KeyboardEvent)=>{
    if(this.state.bootVisible)return;
    if(e.key==='Escape'&&(this.state.menu||this.state.calendar||this.state.quickSettings||this.state.launcher||this.state.overview)){
      e.preventDefault();
      if(this.state.menu)this.setState({menu:undefined},this.restoreActiveFrame);
      else if(this.state.overview)this.closeOverview();
      else if(this.state.quickSettings)this.setState({quickSettings:false},()=>this.focusAfterWorkspacePanel('quick-settings-trigger'));
      else this.setState({calendar:false,quickSettings:false,launcher:false,overview:false},this.restoreActiveFrame);
      return;
    }
    const target=e.target;
    if(target instanceof Element&&(target.closest('input,textarea,select')||(target instanceof HTMLElement&&target.isContentEditable)))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();this.toggleLauncher();return}
    if(e.ctrlKey&&e.altKey&&e.key.toLowerCase()==='o'){e.preventDefault();this.toggleOverview();return}
    if(e.ctrlKey&&e.altKey&&!e.metaKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      const {desktop,mobile,overview,launcher,quickSettings,calendar,menu}=this.state;
      if(overview||launcher||quickSettings||calendar||menu||e.isComposing||e.getModifierState('AltGraph'))return;
      const delta=e.key==='ArrowRight'?1:-1;
      const destination=WORKSPACES[(currentWorkspace(desktop)+delta+WORKSPACES.length)%WORKSPACES.length];
      if(!e.shiftKey){e.preventDefault();this.switchWorkspaceAndFocus(destination);return}
      if(mobile||!desktop.active)return;
      e.preventDefault();
      if(!e.repeat)this.change(s=>s.active?moveWindow(s,s.active,destination):s);
      return;
    }
    if(this.state.mobile||this.state.overview||this.state.launcher||this.state.quickSettings||this.state.calendar||this.state.menu)return;
    if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.code==='Backquote'){e.preventDefault();this.change(s=>cycleWindow(s,e.shiftKey));return}
    if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)&&this.state.desktop.active){e.preventDefault();const id=this.state.desktop.active;this.change(s=>e.key==='ArrowUp'?toggleMaximize(s,id):snapWindow(s,id,e.key==='ArrowDown'?undefined:e.key==='ArrowLeft'?'left':'right',this.viewport()));}
  };
  private change=(fn:(s:DesktopState)=>DesktopState,route=true)=>{
    const time=Date.now();
    this.setState(s=>{const desktop=fn(s.desktop);return {desktop,perceptionSelection:desktop.windows.some(w=>w.appId==='perception')?s.perceptionSelection:undefined,...this.recordDesktopEvents(s,desktop,s.pins,time)}},()=>{if(route)this.route(this.state.desktop.active);if(this.state.desktop.active&&route)this.focusFrame(this.state.desktop.active)});
  };
  openApp=(id:string,updateRoute=true,selection?:ProjectSelection|null)=>{const app=appById(id);if(!app)return;if(app.mode==='external'){window.open(app.url,'_blank','noopener,noreferrer');this.setState({launcher:false,overview:false,menu:undefined,calendar:false,quickSettings:false});return}const time=Date.now();this.setState(s=>{const desktop=openWindow(s.desktop,app,this.viewport());return {desktop,...(updateRoute?this.recordDesktopEvents(s,desktop,s.pins,time):{events:s.events,eventSequence:s.eventSequence}),launcher:false,quickSettings:false,overview:false,calendar:false,menu:undefined,selections:isContentApp(id)?{...s.selections,[id]:selection===null?undefined:selection??(s.desktop.windows.some(w=>w.appId===id)?s.selections[id]:undefined)}:s.selections}},()=>{if(updateRoute)this.route(id);this.focusFrame(id);});};
  private openContent=(app:ContentAppId,id:string|null)=>{if(id!==null&&!validContent(app,id))return;const selection=id===null?null:{id,request:++this.projectRequest};if(this.state.desktop.active===app){this.setState(s=>({selections:{...s.selections,[app]:selection??undefined}}),()=>this.route(app));return}this.openApp(app,true,selection);};
  private openProject=(id:string)=>this.openContent('explorer',id);
  private focusFrame=(id:string)=>document.getElementById('window-'+id)?.focus({preventScroll:true});
  private restoreActiveFrame=()=>{
    const {menu,calendar,quickSettings,launcher,overview,desktop}=this.state;
    if(!menu&&!calendar&&!quickSettings&&!launcher&&!overview&&desktop.active)this.focusFrame(desktop.active);
  };
  private languageRequest=0;
  private systemLanguageChanged=()=>{if(this.state.preference==='system')void this.applyLanguage('system',false)};
  private setLanguage=(preference:LanguagePreference)=>{void this.applyLanguage(preference,true)};
  private applyLanguage=async(preference:LanguagePreference,persist:boolean)=>{
    const request=++this.languageRequest,language=resolveLanguage(preference);
    this.setState({languageLoading:true,languageError:false});
    try{await loadLanguage(language);if(request!==this.languageRequest)return;
      if(persist)saveLanguage(preference);document.documentElement.lang=language;
      this.setState({language,preference,languageLoading:false,languageError:false});
    }catch{if(request===this.languageRequest)this.setState({languageLoading:false,languageError:true})}
  };
  private setTheme=(theme:Theme)=>{this.setState({theme});try{localStorage.setItem('lab-os-theme',theme)}catch{/* storage may be blocked */}};
  private setWallpaper=(wallpaper:WallpaperChoice)=>{this.setState({wallpaper});saveWallpaper(wallpaper)};
  private setRememberLayout=(rememberLayout:boolean)=>{saveRememberLayout(rememberLayout);this.setState({rememberLayout},this.persistLayout)};
  private toggleLauncher=()=>this.setState(s=>({launcher:!s.launcher,quickSettings:false,overview:false,calendar:false,menu:undefined}));
  private toggleOverview=()=>{
    if(this.state.overview){this.closeOverview();return}
    this.setState({overview:true,launcher:false,quickSettings:false,calendar:false,menu:undefined});
  };
  private focusAfterWorkspacePanel=(trigger='activities-trigger')=>{
    const active=this.state.desktop.active;
    if(active)this.focusFrame(active);
    else document.getElementById(trigger)?.focus({preventScroll:true});
  };
  private closeOverview=()=>this.setState({overview:false},this.focusAfterWorkspacePanel);
  private renameWorkspaces=(workspaceNames:WorkspaceNames)=>this.setState({workspaceNames},()=>saveWorkspaceNames(workspaceNames));
  private moveFromOverview=(id:string,workspace:WorkspaceId)=>this.setState(s=>{
    const desktop=relocateWindow(s.desktop,id,workspace);
    return desktop===s.desktop?null:{desktop};
  },()=>this.route(this.state.desktop.active));
  private switchWorkspaceAndFocus=(id:WorkspaceId,trigger?:string)=>this.setState(s=>({desktop:switchWorkspace(s.desktop,id),overview:false,quickSettings:false}),()=>{
    this.route(this.state.desktop.active);
    this.focusAfterWorkspacePanel(trigger);
  });
  private toggleCalendar=()=>this.setState(s=>({calendar:!s.calendar,overview:false,launcher:false,quickSettings:false,menu:undefined}));
  private toggleQuickSettings=()=>this.setState(s=>({quickSettings:!s.quickSettings,launcher:false,overview:false,calendar:false,menu:undefined}));
  private showMenu=(event:React.MouseEvent,id?:string)=>{event.preventDefault();event.stopPropagation();const rect=event.currentTarget.getBoundingClientRect();this.setState({menu:{x:event.clientX||rect.right,y:event.clientY||rect.top,id},calendar:false,quickSettings:false});};
  private appendEvents=(prev:State,items:{kind:DesktopEventKind;appId:string}[],time:number):Pick<State,'events'|'eventSequence'>=>{
    if(!items.length)return {events:prev.events,eventSequence:prev.eventSequence};
    const events=items.map((item,index)=>({...item,time,id:prev.eventSequence+index+1}));
    return {events:[...prev.events,...events].slice(-50),eventSequence:prev.eventSequence+events.length};
  };
  // Record explicit actions in the same update. Boot, layout restore and resize do not log.
  private recordDesktopEvents=(prev:State,desktop:DesktopState,pins:State['pins'],time:number):Pick<State,'events'|'eventSequence'>=>{
    const entries:{kind:DesktopEventKind;appId:string}[]=[];
    if(prev.desktop.windows!==desktop.windows){
      const before=new Map(prev.desktop.windows.map(w=>[w.appId,w])),after=new Map(desktop.windows.map(w=>[w.appId,w]));
      for(const [appId,window] of after){const old=before.get(appId);if(!old)entries.push({kind:'opened',appId});else if(old.minimized!==window.minimized)entries.push({kind:window.minimized?'minimized':'restored',appId})}
      for(const appId of before.keys())if(!after.has(appId))entries.push({kind:'closed',appId});
    }
    if(pins!==prev.pins){
      for(const appId of pins)if(!prev.pins.includes(appId))entries.push({kind:'pinned',appId});
      for(const appId of prev.pins)if(!pins.includes(appId))entries.push({kind:'unpinned',appId});
    }
    return this.appendEvents(prev,entries,time);
  };
  private clearEvents=()=>this.setState({events:[]});
  private notifyTimer=()=>{const time=Date.now();this.setState(s=>s.desktop.windows.some(w=>w.appId==='clocks')?this.appendEvents(s,[{kind:'timer',appId:'clocks'}],time):null)};
  private togglePin=(id:string)=>{if(!appById(id))return;const time=Date.now();this.setState(s=>{const pins=s.pins.includes(id)?s.pins.filter(p=>p!==id):[...s.pins,id];return {pins,...this.recordDesktopEvents(s,s.desktop,pins,time)}},()=>saveDockPins(this.state.pins));};
  private menuItems=():MenuItem[]=>{const id=this.state.menu?.id;if(!id)return [{label:'Activities',icon:'layers',action:this.toggleOverview},{label:'Applications',icon:'grid',action:this.toggleLauncher},{label:'Change background',icon:'settings',action:()=>this.openApp('settings')}];const w=this.state.desktop.windows.find(w=>w.appId===id),items:MenuItem[]=[{label:w?'Activate window':'Open application',icon:'arrow',action:()=>this.openApp(id)},{label:this.state.pins.includes(id)?'Unpin from Dock':'Pin to Dock',icon:'grid',action:()=>this.togglePin(id)}];if(w){if(!this.state.mobile){items.push({label:w.maximized?'Restore window':'Maximize window',icon:'square',action:()=>this.change(s=>toggleMaximize(s,id))});if(this.viewport().width>=680)for(const side of ['left','right'] as const)items.push({label:'Tile '+side,action:()=>this.change(s=>snapWindow(s,id,side,this.viewport()))});if(w.snap)items.push({label:'Restore floating window',action:()=>this.change(s=>snapWindow(s,id,undefined,this.viewport()))})}for(const workspace of WORKSPACES)if(workspace!==workspaceOf(w))items.push({label:'Move to workspace '+(workspace+1),action:()=>this.change(s=>moveWindow(s,id,workspace))});items.push({label:'Minimize window',icon:'minus',action:()=>this.change(s=>minimizeWindow(s,id))},{label:'Close window',icon:'close',action:()=>this.change(s=>closeWindow(s,id))})}return items};
  private dockClick=(id:string)=>{const w=this.state.desktop.windows.find(w=>w.appId===id);if(w&&!w.minimized&&this.state.desktop.active===id&&!this.state.mobile){this.change(s=>minimizeWindow(s,id));return}this.openApp(id);};
  private drag=(event:React.MouseEvent,w:WindowRecord,edge?:ResizeEdge)=>{
    if(this.state.mobile||w.maximized||event.button!==0||(event.target as Element).closest('button')||(edge&&w.snap))return;
    event.preventDefault();this.change(s=>focusWindow(s,w.appId));this.endDrag?.();
    const startX=event.clientX,startY=event.clientY,v=this.viewport(),area=this.area?.getBoundingClientRect();
    let original:Bounds=w,frame:number|undefined,latest:MouseEvent|undefined,started=false,detachTile=Boolean(w.snap);
    const apply=(point:MouseEvent|undefined,finish=false,snap=false)=>{
      if(!point&&!finish)return;
      const viewport=this.viewport();
      const preview=point&&!edge&&area?(point.clientY<=area.top+20?'max':viewport.width>=680&&point.clientX<=area.left+20?'left':viewport.width>=680&&point.clientX>=area.right-20?'right':undefined):undefined;
      const untile=Boolean(point&&detachTile);
      if(point&&untile&&area){
        const tile=effectiveBounds(w,v),ratio=Math.max(.1,Math.min(.9,(startX-area.left-tile.x)/tile.width));
        original={x:startX-area.left-w.width*ratio,y:startY-area.top-22,width:w.width,height:w.height};
      }
      if(untile)detachTile=false;
      const dx=(point?.clientX??startX)-startX,dy=(point?.clientY??startY)-startY;
      const bounds=edge?resizeBounds(original,edge,dx,dy,viewport):{...original,x:original.x+dx,y:original.y+dy};
      this.setState(s=>{
        let desktop=s.desktop;
        if(point&&!s.mobile&&desktop.windows.some(item=>item.appId===w.appId&&!item.maximized&&!item.minimized&&workspaceOf(item)===currentWorkspace(desktop))){
          if(untile)desktop=snapWindow(desktop,w.appId,undefined,viewport);
          desktop=updateBounds(desktop,w.appId,bounds,viewport);
          if(snap&&preview)desktop=preview==='max'?toggleMaximize(desktop,w.appId):snapWindow(desktop,w.appId,preview,viewport);
        }
        const snapPreview=finish||s.mobile?undefined:preview;
        return desktop===s.desktop&&snapPreview===s.snapPreview?null:{desktop,snapPreview};
      },finish?()=>{if(!this.endDrag){document.body.classList.remove('dragging');this.persistLayout()}}:undefined);
    };
    const flush=()=>{frame=undefined;const point=latest;latest=undefined;apply(point)};
    const move=(e:MouseEvent)=>{
      if(!started&&Math.abs(e.clientX-startX)+Math.abs(e.clientY-startY)<4)return;
      started=true;latest=e;
      if(frame===undefined)frame=window.requestAnimationFrame(flush);
    };
    const done=(e?:MouseEvent,discard=false)=>{
      window.removeEventListener('mousemove',move);window.removeEventListener('mouseup',done);window.removeEventListener('blur',blur);
      if(frame!==undefined)window.cancelAnimationFrame(frame);
      this.endDrag=undefined;
      if(discard){document.body.classList.remove('dragging');return}
      // Release coordinates win over any queued movement; blur never applies a snap.
      apply(e&&started?e:latest,true,Boolean(e));
    };
    const blur=()=>done();
    this.endDrag=discard=>done(undefined,discard);
    document.body.classList.add('dragging');window.addEventListener('mousemove',move);window.addEventListener('mouseup',done);window.addEventListener('blur',blur);
  };
  private renderWindow=(w:WindowRecord)=>{const t=(text:string,vars?:Record<string,string|number>)=>translate(this.state.language,text,vars);const app=appById(w.appId)!;const active=this.state.desktop.active===w.appId;const visible=!w.minimized&&workspaceOf(w)===currentWorkspace(this.state.desktop)&&(!this.state.mobile||active);const full=w.maximized||this.state.mobile;const bounds=effectiveBounds(w,this.viewport());return <section key={app.id} id={'window-'+app.id} tabIndex={-1} role="region" aria-label={t('{name} window',{name:t(app.name)})} aria-hidden={!visible} className={'window '+(active?'focused ':'')+(full?'maximized ':'')+(w.snap&&!full?'tiled ':'')+(!visible?'hidden':'')} data-workspace={workspaceOf(w)+1} data-snap={w.snap} style={full?{zIndex:w.z}:{left:bounds.x,top:bounds.y,width:bounds.width,height:bounds.height,zIndex:w.z}} onMouseDown={()=>{if(!active)this.change(s=>focusWindow(s,app.id))}}><header className="window-titlebar" onMouseDown={e=>this.drag(e,w)} onContextMenu={e=>this.showMenu(e,app.id)} onDoubleClick={e=>{if(!(e.target as HTMLElement).closest('button')&&!this.state.mobile)this.change(s=>toggleMaximize(s,app.id))}}><span className="window-title"><AppIcon name={app.icon}/><span>{t(app.name)}</span></span><span className="window-controls"><button aria-label={t('Minimize {name}',{name:t(app.name)})} title={t("Minimize")} onClick={()=>this.change(s=>minimizeWindow(s,app.id))}><Icon name="minus" size={15}/></button>{!this.state.mobile&&<button aria-label={t(w.maximized?'Restore {name}':'Maximize {name}',{name:t(app.name)})} title={t(w.maximized?'Restore':'Maximize')} onClick={()=>this.change(s=>toggleMaximize(s,app.id))}><Icon name={w.maximized?'restore':'square'} size={14}/></button>}<button className="close" aria-label={t('Close {name}',{name:t(app.name)})} title={t("Close")} onClick={()=>this.change(s=>closeWindow(s,app.id))}><Icon name="close" size={15}/></button></span></header><div className="window-content"><AppRuntime app={app} perceptionSelection={app.id==='perception'?this.state.perceptionSelection:undefined} perceptionFocusReady={app.id==='perception'?!this.state.bootVisible:undefined} openPerceptionLesson={app.id==='perception'?this.openPerceptionLesson:undefined} desktopInfo={['systemmonitor','softwarecenter','notifications'].includes(app.id)?{windows:this.state.desktop.windows.map(({appId,minimized})=>({appId,minimized})),active:this.state.desktop.active,pins:this.state.pins,events:this.state.events,togglePin:this.togglePin,clearEvents:this.clearEvents}:undefined} notifyTimer={app.id==='clocks'?this.notifyTimer:undefined} onInitialLoadSettled={this.initialAppSettled} openApp={this.openApp} openContent={this.openContent} contentSelection={isContentApp(app.id)?this.state.selections[app.id]:undefined} theme={this.state.theme} setTheme={this.setTheme} wallpaper={this.state.wallpaper} setWallpaper={this.setWallpaper} rememberLayout={this.state.rememberLayout} setRememberLayout={this.setRememberLayout} visible={visible} active={active&&visible} projectSelection={app.id==='explorer'?this.state.selections.explorer:undefined}/></div>{!full&&!w.snap&&(['n','s','e','w','ne','nw','se','sw'] as const).map(edge=><div key={edge} className={'resize-edge resize-'+edge+(edge==='se'?' resize-handle':'')} title={edge==='se'?t('Resize window'):undefined} aria-hidden="true" onMouseDown={e=>{e.stopPropagation();this.drag(e,w,edge)}}/>) }</section>};
  render(){const {workspaceNames,language,preference,languageLoading,languageError,desktop,theme,launcher,clock,mobile,quickSettings,wallpaper,overview,calendar,menu,pins,snapPreview}=this.state;const t=(text:string,vars?:Record<string,string|number>)=>translate(language,text,vars);const dockApps=[...pins.map(id=>appById(id)!).filter(Boolean),...apps.filter(a=>!pins.includes(a.id)&&desktop.windows.some(w=>w.appId===a.id))];return <LanguageContext.Provider value={{language,preference,languageLoading,languageError,setLanguage:this.setLanguage}}><main className={'os theme-'+theme+(mobile?' mobile':'')}><header className="topbar" ref={el=>{el?.toggleAttribute('inert',overview)}}>
    <button className="activities" id="activities-trigger" aria-controls={overview?'activities-overview':undefined} aria-label={t("Activities")} title={[t("Activities (Ctrl + Alt + O)"),workspaceNames[currentWorkspace(desktop)]].filter(Boolean).join(" · ")} onClick={this.toggleOverview} aria-expanded={overview}><span className="workspace-indicator" aria-hidden="true">{WORKSPACES.map(id=><i key={id} className={currentWorkspace(desktop)===id?'current':''}/>)}</span></button>
    <button className="contact-trigger" aria-label={t('Contact & links')} title={t('Contact & links')} onClick={()=>this.openApp('contacts')}><Icon name="contacts" size={16}/></button>
    <button className="clock calendar-trigger" aria-label={t("Open calendar")} aria-expanded={calendar} onClick={this.toggleCalendar}><time dateTime={clock.toISOString()}>{new Intl.DateTimeFormat(language,{weekday:'short',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(clock)}</time></button>{calendar&&<Calendar today={clock} onClose={()=>this.setState({calendar:false})}/>}
    <div className="top-right"><LanguageSelect compact/><button className="quick-settings-trigger" id="quick-settings-trigger" aria-label={t("Quick settings")} title={t("Quick settings")} aria-expanded={quickSettings} aria-controls={quickSettings?'quick-settings':undefined} onClick={this.toggleQuickSettings}><Icon name={theme==='dark'?'moon':'sun'} size={16}/><span className="down-chevron"><Icon name="chevron" size={16}/></span></button></div>
    {quickSettings&&<><button className="quick-settings-dismiss" aria-label={t("Dismiss quick settings")} tabIndex={-1} onClick={this.toggleQuickSettings}/><section id="quick-settings" className="quick-settings" aria-label={t("Quick settings")}><div className="quick-settings-heading"><strong>{t("Appearance")}</strong><button className="icon-button" aria-label={t("Open settings")} title={t("Open Settings")} onClick={()=>this.openApp('settings')}><Icon name="settings" size={19}/></button></div><div className="quick-theme-options">{(['light','dark'] as const).map(t=><button key={t} className={'quick-theme '+(theme===t?'selected':'')} aria-pressed={theme===t} onClick={()=>this.setTheme(t)}><Icon name={t==='light'?'sun':'moon'} size={18}/><span>{translate(language,t==='light'?'Yaru Light':'Yaru Dark')}</span>{theme===t&&<Icon name="check" size={16}/>}</button>)}</div><WorkspaceQuickSwitch active={currentWorkspace(desktop)} names={workspaceNames} onSwitch={id=>this.switchWorkspaceAndFocus(id,"quick-settings-trigger")}/><div className="quick-settings-actions"><button className="quiet" onClick={()=>this.openApp('notifications')}>{t('Notifications')}</button><button className="quiet" onClick={()=>this.openApp('systemmonitor')}>{t('System Monitor')}</button></div></section></>}
    </header><div className="desktop" ref={el=>{el?.toggleAttribute('inert',overview)}}><nav className="dock" aria-label={t("Application dock")}><div className="dock-apps">{dockApps.map(a=>{const w=desktop.windows.find(w=>w.appId===a.id);return <button key={a.id} className={'dock-button '+(desktop.active===a.id?'active':'')+(w?' running':'')} onClick={()=>this.dockClick(a.id)} onContextMenu={e=>this.showMenu(e,a.id)} onKeyDown={e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();const b=e.currentTarget.getBoundingClientRect();this.setState({menu:{x:b.right,y:b.top,id:a.id}})}}} title={t(a.name)} aria-label={t('Launch {name}',{name:t(a.name)})}><span className="dock-icon"><AppIcon name={a.icon}/></span><span className="dock-label">{t(a.name)}</span></button>})}</div><div className="dock-spacer"/><button className="dock-button launcher-button" aria-label={t("Show applications")} aria-expanded={launcher} onClick={this.toggleLauncher}><span className="dock-icon"><Icon name="grid" size={24}/></span><span className="dock-label">{t("Apps")}</span></button></nav><div ref={el=>{this.area=el}} className="workspace" onContextMenu={e=>{if(e.target===e.currentTarget||((e.target as Element).closest('.wallpaper')))this.showMenu(e)}}><Wallpaper choice={wallpaper}/>{desktop.windows.map(this.renderWindow)}{snapPreview&&<div className={'snap-preview '+snapPreview} aria-hidden="true"/>}{!desktop.active&&!launcher&&!overview&&<div className="desktop-welcome"><p>{t("Choose an application from the dock.")}</p><button className="primary" onClick={()=>this.openApp('workbench')}>{t("Open Workbench")} <Icon name="arrow" size={16}/></button></div>}</div></div>{overview&&<Overview desktop={desktop} names={workspaceNames} onRename={this.renameWorkspaces} onMove={this.moveFromOverview} onSwitch={this.switchWorkspaceAndFocus} onOpen={id=>this.openApp(id)} onClose={this.closeOverview} onApplications={()=>this.setState({overview:false,launcher:true})}/>} {launcher&&<Launcher onOpen={this.openApp} onProject={this.openProject} onAppMenu={(e,id)=>this.showMenu(e,id)} onClose={()=>this.setState({launcher:false})}/>} {menu&&<DesktopMenu x={menu.x} y={menu.y} items={this.menuItems()} onClose={()=>this.setState({menu:undefined})}/>}</main>{this.state.bootVisible&&<BootScreen style={this.state.bootStyle} desktopReady={this.state.bootDesktopReady} languagePending={!this.state.bootDesktopReady||languageLoading} appPending={!!this.state.bootAppPending} onSkip={this.finishBoot}/>}</LanguageContext.Provider>}
}
