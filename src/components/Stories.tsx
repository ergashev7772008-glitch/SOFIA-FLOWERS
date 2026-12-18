import {tr} from '../locale';
import {flushSync} from 'react-dom';
import {useLayoutEffect,useEffect,useRef,useState} from 'react';
import {Plus,X,Pause,Play,Volume2,VolumeX,Trash2} from 'lucide-react';

type Story={id:string;created:number;video:boolean};
const src=(s:Story)=>'/api/stories/'+s.id;
const extensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/quicktime':'mov','video/webm':'webm'};
function seen(id:string){try{return !!localStorage.getItem('seen:'+id);}catch{return false;}}
export function Stories({auth}:{auth?:string}){
  const [items,set]=useState<Story[]>([]);
  const [current,open]=useState('');
  const [busy,wait]=useState(false);
  const [msg,say]=useState('');
  const input=useRef<HTMLInputElement>(null);
  const version=useRef(0);
  async function refresh(){
    const ticket=++version.current;
    const r=await fetch('/api/stories',{cache:'no-store'});
    if(!r.ok)throw Error();
    const data:Story[]=await r.json();
    if(version.current===ticket)set(data);
  }
  useEffect(()=>{
    const update=()=>{if(!document.hidden)void refresh().catch(()=>{if(auth)say(tr("Hikoyalar yuklanmadi."));});};
    update();
    const timer=setInterval(update,60000);
    window.addEventListener('focus',update);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',update);};
  },[auth]);
  async function publish(file:File){
    if(!auth||busy)return;
    const ext=extensions[file.type];
    if(!ext||file.size>50*1024*1024||!file.size){say('JPG, PNG, WebP, MP4, MOV yoki WebM tanlang. Ko‘pi bilan 50 MB.');return;}
    wait(true);say(tr('Yuklanmoqda…'));
    try{
      const {upload}=await import('@vercel/blob/client');
      await upload('shop/stories/'+crypto.randomUUID()+'.'+ext,file,{
        access:'private',contentType:file.type,handleUploadUrl:'/api/admin/story-token',
        headers:{Authorization:auth},multipart:file.size>5*1024*1024,
        onUploadProgress:e=>say('Yuklanmoqda · '+Math.round(e.percentage)+'%')
      });
      await refresh();say('Hikoya joylandi.');
    }catch{say('Hikoyani yuklab bo‘lmadi. Panelni yangilab qayta tekshiring.');}
    finally{wait(false);}
  }
  async function remove(id:string){
    if(!auth||!confirm('Hikoya o‘chirilsinmi?'))return;
    wait(true);
    try{
      const r=await fetch('/api/admin/stories/'+id,{method:'DELETE',headers:{Authorization:auth}});
      if(!r.ok)throw Error();
      version.current++;set(old=>old.filter(s=>s.id!==id));say('O‘chirildi.');
    }catch{say('O‘chirib bo‘lmadi.');}finally{wait(false);}
  }
  const index=items.findIndex(s=>s.id===current);
  if(!auth&&!items.length)return null;
  return <div className={auth?'mb-5 rounded-2xl bg-white p-4 text-[#542036]':'mb-5 text-[#fff2e9]'}>
    {auth&&<><h2 className="text-2xl font-semibold">{tr("Hikoyalar")}</h2>
      <p className="text-sm">24 soat · Rasm yoki video · 50 MB gacha</p>
      <input type="file" hidden ref={input} accept={Object.keys(extensions).join(',')} onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';if(file)void publish(file);
      }}/>
      <div role="status" className="text-sm">{msg}</div></>}
    <div aria-label={tr("Hikoyalar")} className="flex gap-3 overflow-x-auto px-2 py-3">
      {auth&&<button type="button" disabled={busy} className="flex shrink-0 flex-col items-center gap-1 text-xs" onClick={()=>input.current?.click()}>
        <span className="grid size-[74px] place-items-center rounded-full border-2 border-dashed border-[#77354d] bg-[#fff3f6]"><Plus/></span>{tr("Qo‘shish")}</button>}
      {items.map((s,i)=><div key={s.id} className="shrink-0 text-center">
        <button type="button" aria-label={i+1+tr("-hikoyani ochish")} onClick={()=>flushSync(()=>open(s.id))}
          data-fresh={!seen(s.id)} style={{background:seen(s.id)?'#c8bec2':'conic-gradient(from 205deg,#ffb900,#ff3939,#fa007b,#9135ff,#ff007b,#ffb900)'}}
          className="relative block size-[74px] rounded-full p-[4px]">
          <span className="block size-full overflow-hidden rounded-full border-[3px] border-white bg-[#77354d]">
          {s.video?<><video id={'story-'+s.id} src={src(s)} muted playsInline preload={i===0||i===index+1?'auto':'metadata'} className="size-full object-cover"/><Play size={22} fill="white" className="absolute left-[26px] top-[26px] text-white"/></>:
            <img alt="" loading="lazy" src={src(s)} className="size-full object-cover"/>}</span>
          {!seen(s.id)&&<b className="sf-new">{tr("Yangi")}</b>}
        </button>
        {auth&&<button type="button" disabled={busy} onClick={()=>remove(s.id)} className="mt-1 inline-flex items-center gap-1 py-2 text-xs"><Trash2 size={14}/>{tr("O‘chirish")}</button>}
      </div>)}
    </div>
    {index>=0&&<Viewer items={items} index={index} open={open}/>}
  </div>;
}

function Viewer({items,index,open}:{items:Story[];index:number;open:(id:string)=>void}){
  const modal=useRef<HTMLDialogElement>(null);
  const [muted,mute]=useState(false);
  useEffect(()=>{
    const el=modal.current!,root=document.documentElement,old=root.style.overflow;
    root.style.overflow='hidden';el.showModal();
    return ()=>{el.close();root.style.overflow=old;};
  },[]);
  function move(n:number){open(items[Math.max(0,index+n)]?.id||'');}
  return <dialog ref={modal} aria-label={tr("SOFIA FLOWERS hikoyalari")} onCancel={()=>open('')}
    onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);}}
    style={{position:'fixed',inset:0,width:'100%',height:'100dvh',maxHeight:'100%',maxWidth:'100%',margin:0,padding:0,background:'#130910',color:'white'}}>
    <style>{`
      @keyframes storyIn {from{opacity:.25;transform:scale(.985)}to{opacity:1;transform:none}}
      .storyFrame{width:min(100vw,56.25dvh);min-width:min(100vw,340px);background:#100c0e}
      @media(prefers-reduced-motion:no-preference){.storyFrame{animation:storyIn .12s ease-out}}
      @media(max-width:600px){.storyFrame{width:100%}}
    `}</style>
    {items[index+1] && !items[index+1].video && <img hidden alt="" src={src(items[index+1])}/>}
    <Slide key={items[index].id} story={items[index]} move={move} muted={muted} mute={mute} count={items.length} index={index} close={()=>open('')}/>
  </dialog>;
}

function Slide({story,move,muted,mute,count,index,close}:{story:Story;move:(n:number)=>void;muted:boolean;mute:(m:boolean)=>void;count:number;index:number;close:()=>void}){
  const video=useRef<HTMLVideoElement|null>(null);
  const slot=useRef<HTMLDivElement>(null);
  const [paused,pause]=useState(false),[ready,setReady]=useState(false),[error,fail]=useState(false);
  const [blocked,setBlocked]=useState(false);
  function playVideo(v:HTMLVideoElement,silent:boolean){
    v.muted=silent;
    v.play().catch(e=>{
      if(video.current!==v||e.name==='AbortError')return;
      if(!silent&&e.name==='NotAllowedError'){
        setBlocked(true);
        v.muted=true;
        v.play().catch(()=>{if(video.current===v)pause(true);});
      }else pause(true);
    });
  }
  function toggleSound(){
    const silent=!(muted||blocked);
    mute(silent);setBlocked(false);
    if(video.current){
      video.current.muted=silent;
      if(!silent){pause(false);playVideo(video.current,false);}
    }
  }
  const bar=useRef<HTMLDivElement>(null);
  const frame=useRef<HTMLDivElement>(null);
  const held=useRef(false),elapsed=useRef(0),start=useRef([0,0,0]);
  const next=useRef(move);next.current=move;
  function loaded(){
    setReady(true);
    try{localStorage.setItem('seen:'+story.id,'1');}catch{}
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)pause(true);};
    document.addEventListener('visibilitychange',hide);
    return ()=>document.removeEventListener('visibilitychange',hide);
  },[]);
  // Move the buffered thumbnail player into the dialog without assigning a second src.
  useLayoutEffect(()=>{
    if(!story.video||!slot.current)return;
    const v=document.getElementById('story-'+story.id) as HTMLVideoElement|null;
    const home=v?.parentElement;
    if(!v||!home){fail(true);return;}
    const oldClass=v.className;
    video.current=v;
    v.className='size-full object-contain';
    slot.current.appendChild(v);
    v.preload='auto';
    v.onended=()=>next.current(1);
    v.onerror=()=>fail(true);
    v.onloadeddata=loaded;
    if(v.error)v.load();
    else if(v.readyState>=2)loaded();
    return ()=>{
      video.current=null;
      v.onended=null;v.onerror=null;v.onloadeddata=null;
      v.pause();v.muted=true;
      if(v.readyState>=1)v.currentTime=0;
      v.className=oldClass;
      home.prepend(v);
    };
  },[story.id]);
  useLayoutEffect(()=>{
    const v=video.current;
    if(!v)return;
    if(paused||error)v.pause();
    else if(!held.current)playVideo(v,muted||blocked);
  },[paused,error,muted,blocked]);
  useEffect(()=>{
    const v=video.current;
    if(paused||error)return;
    if(!ready)return;
    let last=performance.now(),id=0;
    function tick(now:number){
      if(!held.current&&!document.hidden){
        if(!v)elapsed.current+=Math.max(0,now-last);
        const fraction=v?(v.duration?v.currentTime/v.duration:0):elapsed.current/6000;
        if(bar.current)bar.current.style.transform='scaleX('+Math.min(1,fraction)+')';
        if(!v&&fraction>=1){next.current(1);return;}
      }
      last=now;id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[paused,ready,error]);
  const media="absolute inset-0 size-full object-contain pointer-events-none";
  return <div ref={frame} className="storyFrame relative mx-auto h-full overflow-hidden select-none">
    {story.video?<div ref={slot} className={media}/>: 
      <img alt="SOFIA FLOWERS" src={src(story)} className={media} onLoad={loaded} onError={()=>fail(true)}/>}
    {(!ready||error)&&<p className="absolute top-1/2 w-full text-center">{error?tr("Ochilmadi. Keyingisiga o‘tish uchun o‘ng tomonni bosing."):tr('Yuklanmoqda…')}</p>}
    <div className="absolute inset-0 touch-none" onPointerDown={e=>{
      held.current=true;e.currentTarget.setPointerCapture(e.pointerId);start.current=[e.clientX,e.clientY,Date.now()];
      if(!paused)video.current?.pause();
    }} onPointerMove={e=>{
      if(!held.current||!frame.current||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const dx=e.clientX-start.current[0],dy=e.clientY-start.current[1];
      frame.current.style.transition='none';
      frame.current.style.transform='translate3d('+dx*.32+'px,'+Math.max(dy,0)*.38+'px,0)';
    }} onPointerCancel={()=>{if(frame.current)frame.current.style.transform='';held.current=false;pause(true);}} onPointerUp={e=>{
      if(frame.current){frame.current.style.transition='transform .18s ease-out';frame.current.style.transform='';}
      held.current=false;
      const [x,y,t]=start.current,dx=e.clientX-x,dy=e.clientY-y;
      if(!paused&&video.current)playVideo(video.current,muted||blocked);
      if(dy>90&&dy>Math.abs(dx))close();
      else if(Math.abs(dx)>42)move(dx<0?1:-1);
      else if(Date.now()-t<350)move(x-e.currentTarget.getBoundingClientRect().left<e.currentTarget.clientWidth*.35?-1:1);
    }}/>
    {blocked&&<button type="button" className="absolute bottom-[12%] left-1/2 -translate-x-1/2 flex items-center gap-2 whitespace-nowrap rounded-full bg-black/75 px-5 py-3 text-white" onClick={toggleSound}><Volume2 size={19}/>{tr("Ovozni yoqish")}</button>}
    <div className="pointer-events-none [&_button]:pointer-events-auto absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 to-transparent px-3 pb-8" style={{paddingTop:'calc(env(safe-area-inset-top) + 12px)'}}>
      <div className="flex gap-1">{Array.from({length:count},(_,i)=><div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"><div ref={i===index?bar:null} className="h-full origin-left bg-white" style={{transform:'scaleX('+(i<index?1:0)+')'}}/></div>)}</div>
      <div className="mt-2 flex items-center">
        <img src="/sofia-wordmark.svg" alt="SOFIA FLOWERS" width="90"/>
        <span className="ml-2 mr-auto text-xs">{new Date(story.created).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tashkent'})}</span>
        {story.video&&<button className="p-3" aria-label={muted||blocked?tr("Ovozni yoqish"):tr("Ovozni o‘chirish")} onClick={toggleSound}>{muted||blocked?<VolumeX/>:<Volume2/>}</button>}
        <button className="p-3" aria-label={paused?tr("Davom etish"):tr("Pauza")} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
        <button className="p-3" aria-label={tr("Yopish")} onClick={close}><X/></button>
      </div>
    </div>
  </div>;
}

