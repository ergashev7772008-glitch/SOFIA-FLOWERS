import {limit} from '../rewards';
import {useEffect,useRef,useState} from 'react';
import {Instagram,Send,X} from 'lucide-react';
import {customerHeaders,customerAuth} from '../customerAuth';
import {flight} from '../flight';

type Social = 'instagram'|'telegram';
type Run = {id:string;seed:number};
type Status = {periodPoints:number;resetAt:number;code:string;bot?:string;ig:boolean;game:number;instagram?:boolean;telegram?:boolean;run?:Run;added:number};
const number = (n:number)=>n.toLocaleString('uz-UZ');
const primary = 'block w-full rounded-2xl bg-[#701f40] text-white py-3 font-semibold';
async function request(action:string,data={}) {
  const res=await fetch('/api/rewards',{method:'POST',headers:{...await customerHeaders(),'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
  if (!res.ok) throw Error(String(res.status));
  return await res.json() as Status;
}

export function Promo({login}:{login:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const links={instagram:'https://www.instagram.com/sofiafloweers/',telegram:'https://t.me/sofia_flowerss'};
  const [opened,mark]=useState<Partial<Record<Social,boolean>>>({});
  const [status,set]=useState<Status|null>(null);
  const [run,play]=useState<Run|null>(null);
  const [busy,wait]=useState(false);
  const [msg,say]=useState('');
  const [guest,setGuest]=useState(true);
  useEffect(()=>{
    const show=()=>{
      dialog.current?.showModal();
      customerHeaders().then(async h=>{
        setGuest(!h.Authorization);
        set(h.Authorization?await request('status'):null);
      }).catch(()=>say('Kabinetni qayta oching.'));
    };
    window.addEventListener('show-promo',show);
    try {
      if (!sessionStorage.sofiaWelcome && !location.search.includes('kabinet')) {
        show(); sessionStorage.sofiaWelcome='1';
      }
    } catch {show();}
    return ()=>window.removeEventListener('show-promo',show);
  },[]);
  useEffect(()=>{
    if (!status?.resetAt) return;
    const timeout=setTimeout(()=>{void request('status').then(set).catch(()=>{});},Math.max(1000,status.resetAt-Date.now()+500));
    return ()=>clearTimeout(timeout);
  },[status]);
  async function submit(action:string,data={}) {
    wait(true); say('');
    try {
      const result=await request(action,data);
      set(result);
      if(action==='start') play(result.run!);
      else {
        say(result.added?'+'+number(result.added)+' ball hisobingizga qo‘shildi!':'Yana urinib ko‘ring.');
        window.dispatchEvent(new Event('refresh-points'));
      }
    } catch (e) {
      const error=(e as Error).message;
      say(error==='422'?'Obuna aniqlanmadi. Kodni yuboring va qayta tekshiring.':error==='409'?'Bu hisob avval bog‘langan yoki holat o‘zgargan.':'Bonus saqlanmadi. Kabinetdan qayta oching.');
    }
    finally {wait(false);}
  }
  return <dialog ref={dialog} aria-label="Sofia bonuslari" onCancel={e=>{if(run||busy)e.preventDefault();}}
    style={{margin:'auto',border:0,padding:0,width:'min(92vw,400px)',maxHeight:'90dvh',borderRadius:26,background:'#fff9f3',color:'#491325'}}
    className="backdrop:bg-black/50">
    {run?<Garden run={run} remaining={limit-(status?.periodPoints||0)} finish={(frames,taps)=>{play(null);void submit('finish',{run:run.id,frames,taps});}}/>:
    <div className="text-center p-5 relative">
      <button aria-label="Yopish" className="absolute right-2 top-2 p-3" onClick={()=>dialog.current?.close()}><X size={20}/></button>
      <div className="text-xs tracking-[.25em] mt-2">SOFIA FLOWERS</div>
      <h2 className="text-3xl font-serif my-4">Sizga sovg‘a 🌷</h2>
      {(['instagram','telegram'] as const).map(k=>
        <div key={k} className="rounded-2xl bg-white border border-rose-100 p-3 mb-2">
          <div className="flex items-center gap-2 font-semibold">{k==='instagram'?<Instagram/>:<Send/>}
            {k==='instagram'?'Instagram':'Telegram'}
            <span className="ml-auto text-sm">{status?.[k]?'✓ Olindi':'+20 000 ball'}</span>
          </div>
          {!status?.[k] && <div className="mt-2 text-sm">
            <a href={links[k]} target="_blank" rel="noopener noreferrer" className="underline" onClick={()=>mark({...opened,[k]:true})}>Obuna bo‘lish ↗</a>
            {opened[k] && status && ((k==='telegram'?status.bot:status.ig)?<div className="mt-2">
              <button className="font-mono select-all" onClick={()=>navigator.clipboard?.writeText(status.code)}> {status.code} </button>
              <p>Kodni nusxalab <a className="underline" target="_blank" rel="noopener noreferrer" href={k==='telegram'?'https://t.me/'+status.bot:links.instagram}>{k==='telegram'?'botga':'Instagram Direct’ga'}</a> yuboring.</p>
              <button disabled={busy} className="font-bold p-2" onClick={()=>submit(k,{code:status.code})}>Obunani tekshirish</button>
            </div>:<p>Avtomatik tekshiruv hali ulanmagan.</p>)}
          </div>}
        </div>)}
      <div className="rounded-2xl bg-[#f7e6e8] py-4 px-3 mb-3">
        <h3 className="font-serif text-2xl">🐦 Gulzor parvozi</h3>
        <p className="text-sm my-2">Har bir gul oralig‘idan o‘ting va 1 000 ball oling. Har 15 kunda 25 000 ballgacha.</p>
        {status && <><p className="text-sm mb-2">{number(status.periodPoints)} / 25 000 ball</p>
          {!!status.resetAt && <p className="text-xs mb-3">Limit yangilanadi · {new Date(status.resetAt).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</p>}
          <button className={primary} disabled={busy||status.periodPoints>=limit} onClick={()=>submit('start')}>{status.periodPoints>=limit?'15 kunlik limitga yetdingiz':'O‘ynash'}</button></>}
      </div>
      <p role="status" className="text-sm mb-2">{busy?'Kuting…':msg}</p>
      {guest && <button className={primary} onClick={()=>{dialog.current?.close();login();}}>{customerAuth?'Ball olish uchun kirish':'Kabinetga o‘tish'}</button>}
      <button className="pt-4 text-sm underline" onClick={()=>dialog.current?.close()}>Katalogga qaytish</button>
    </div>}
  </dialog>;
}

function Garden({run,finish,remaining}:{run:Run;remaining:number;finish:(frames:number,taps:number[])=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const stop=useRef(()=>{});
  useEffect(()=>{
    const board=canvas.current!, ctx=board.getContext('2d')!, game=flight(run.seed);
    ctx.scale(2,2);
    const taps:number[]=[];
    let start=0, raf=0, done=false;
    function end(){
      if(done)return;
      done=true; cancelAnimationFrame(raf);
      finish(Math.max(1,game.state.frame),taps.filter(t=>t<game.state.frame));
    }
    stop.current=end;
    function draw(){
      const {y,gates,score,frame}=game.state;
      ctx.clearRect(0,0,320,380);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      for(const {x,center} of gates){
        ctx.fillStyle='#46765e';
        ctx.fillRect(x-6,0,12,center-70);
        ctx.fillRect(x-6,center+70,12,380);
        ctx.font='30px sans-serif';
        for(const delta of [-71,71])ctx.fillText('🌸',x,center+delta);
      }
      ctx.save();
      ctx.translate(66,y);
      function oval(x:number,y:number,w:number,h:number,color:string){
        ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      }
      oval(-10,1,7,3,'#126762');
      oval(0,0,12,10,'#087977');
      oval(3,4,8,5,'#ffe4ab');
      oval(-5,-2+5*Math.sin(frame*.4),8,4,'#60d5ba');
      oval(6,-3,3,3,'white');oval(7,-3,1.6,1.6,'#261c36');
      ctx.fillStyle='#ed803d';ctx.beginPath();ctx.moveTo(10,-2);ctx.lineTo(19,1);ctx.lineTo(10,3);ctx.fill();
      ctx.restore();
      ctx.fillStyle='#491325';ctx.font='bold 18px sans-serif';
      ctx.fillText('+'+number(Math.min(remaining,score*1000))+' ball',160,25);
      if(!frame)ctx.fillText('Uchish uchun bosing',160,260);
    }
    function tick(now:number){
      const target=Math.floor((now-start)*.06);
      while(game.state.frame<target&&!game.state.over)game.step(taps.at(-1)===game.state.frame);
      draw();
      if(game.state.over||game.state.score*1000>=remaining)end();else raf=requestAnimationFrame(tick);
    }
    function tap(){
      if(!start){start=performance.now();raf=requestAnimationFrame(tick);}
      if(taps.at(-1)!==game.state.frame)taps.push(game.state.frame);
    }
    function key(e:KeyboardEvent){if(e.code==='Space'){e.preventDefault();if(!e.repeat)tap();}}
    draw();board.addEventListener('pointerdown',tap);window.addEventListener('keydown',key);
    return ()=>{cancelAnimationFrame(raf);board.removeEventListener('pointerdown',tap);window.removeEventListener('keydown',key);};
  },[run]);
  return <div className="p-3 text-center">
    <canvas ref={canvas} width={640} height={760} style={{width:'min(100%,55dvh)',margin:'auto',touchAction:'none',borderRadius:18,background:'linear-gradient(#cfeee9,#fff4d8 70%,#e2eac9)'}}/>
    <p className="text-sm my-3">Ekranni yoki bo‘sh joy tugmasini bosib uching.</p>
    <button className={primary} onClick={()=>stop.current()}>Yakunlash va saqlash</button>
  </div>;
}
