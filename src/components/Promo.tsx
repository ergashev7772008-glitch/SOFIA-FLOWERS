import {limit,flightPoints} from '../rewards';
import {useEffect,useRef,useState} from 'react';
import {Instagram,Send,X} from 'lucide-react';
import {customerHeaders,customerAuth} from '../customerAuth';
import {flight} from '../flight';

type Social = 'instagram'|'telegram';
type Run = {id:string;seed:number};
type Status = {periodPoints:number;resetAt:number;code:string;bot?:string;ig:boolean;game:number;instagram?:boolean;telegram?:boolean;run?:Run;added:number};
const number = (n:number)=>n.toLocaleString('uz-UZ');
const nextDate=(ms:number)=>new Date(ms).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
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
  const [round,summary]=useState<number|null>(null);
  const [best,record]=useState(0);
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
    const refresh=()=>{
      if(dialog.current?.open && !dialog.current.querySelector('canvas') && !document.hidden)
        customerHeaders().then(async h=>{
          if(h.Authorization) set(await request('status'));
        }).catch(()=>{});
    };
    const timer=setInterval(refresh,30000);
    window.addEventListener('focus',refresh);
    window.addEventListener('show-promo',show);
    try {
      if (!sessionStorage.sofiaWelcome && !location.search.includes('kabinet')) {
        show(); sessionStorage.sofiaWelcome='1';
      }
    } catch {show();}
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('show-promo',show);};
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
      if(action==='start') {summary(null);play(result.run!);}
      else {
        say(result.added?'+'+number(result.added)+' ball kartochkangizga qo‘shildi!':action==='finish' && result.resetAt?'Rekord uchun parvoz. Bu davr bonusi allaqachon olingan.':action==='finish'?'1 ball uchun kamida 4 ta to‘siqdan o‘ting.':'Yana urinib ko‘ring.');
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
    className="sfWelcome">
    {run?<Garden run={run} remaining={status?.resetAt?0:limit} finish={(frames,taps,score)=>{
      summary(score);play(null);
      let high=Math.max(best,score);
      try{high=Math.max(high,Number(localStorage.sfFlightBest)||0);localStorage.sfFlightBest=String(high);}catch{}
      record(high);void submit('finish',{run:run.id,frames,taps});}}/>:
    round!==null?<div className="text-center p-6 bg-gradient-to-b from-rose-100 to-orange-50">
      <p className="text-xs tracking-widest">GULZOR PARVOZI</p>
      <h2 className="text-3xl font-serif my-4">{round>=100?'Mukammal parvoz!':'Parvoz yakunlandi'}</h2>
      <div className="text-5xl font-bold">{round}</div>
      <p className="mt-2">To‘siqlar · Rekord {best}</p>
      <p className="my-4 text-sm" role="status">{busy?'Kuting…':msg}</p>
      {status && <button disabled={busy} className={primary} onClick={()=>submit('start')}>Qayta o‘ynash</button>}
      {status?.resetAt ? <p className="text-xs mt-3">Keyingi bonus · {nextDate(status.resetAt)}</p> : null}
      <button disabled={busy} className="mt-4 underline" onClick={()=>{summary(null);say('');}}>Bonuslarga qaytish</button>
    </div>:<div className="text-center relative">
      <style>{`
        .sfWelcome::backdrop{background:#200d1ba6}
        .sfWelcome[open]{animation:sfReveal .34s cubic-bezier(.22,1,.36,1) both}
        .sfHero{position:relative;isolation:isolate;overflow:hidden;color:#fff8eb;padding:22px 12px 20px;background:radial-gradient(ellipse at top,#9b4161,#541630 80%)}
        .sfHero svg{position:absolute;z-index:-1;top:50%;opacity:.46;width:118px;overflow:visible}
        .sfHero ellipse{transform-box:view-box;transform-origin:center;animation:sfBloom 1s ease-out both}
        .sfWelcome .sfOffer{animation:sfRise .32s .08s both;box-shadow:0 5px 14px #6a14320a}
        .sfWelcome .sfOffer+.sfOffer{animation-delay:.14s}
        .sfOffer>a{display:flex;align-items:center;gap:10px;text-align:left;min-height:52px;color:#45152a}
        .sfOffer a:active{transform:scale(.98)}
        .sfOffer .sfIcon{display:grid;place-items:center;flex:none;color:white;width:42px;height:42px;border-radius:15px}
        .sfOffer .sfAction{margin-left:auto;padding:9px 12px;font-size:13px;border-radius:999px;color:white;font-weight:600}
        @keyframes sfReveal{from{opacity:0;transform:translateY(24px) scale(.93)}to{opacity:1;transform:none}}
        @keyframes sfRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        @keyframes sfBloom{from{opacity:0;scale:.1}to{opacity:1;scale:1}}
        @media(prefers-reduced-motion:reduce){.sfWelcome[open],.sfHero ellipse,.sfWelcome .sfOffer{animation:none}}
        @media(max-width:370px){.sfOffer .sfAction{padding:8px;font-size:11px}.sfOffer .sfIcon{width:32px;height:34px}.sfOffer>a{gap:6px}}
      `}</style>
      <div className="sfHero">
        {[0,1].map(i=><svg aria-hidden="true" key={i} viewBox="0 0 120 120" style={i?{right:-64,top:-28}:{left:-60,top:42}}>
          {Array.from({length:12},(_,j)=><g key={j} transform={'rotate('+j*30+' 60 60)'}>
            <ellipse cx="60" cy="32" rx="13" ry="30" stroke="#ffdcaf" fill="#f2a7b62a" style={{animationDelay:j*32+'ms'}}/>
          </g>)}
          <circle cx="60" cy="60" r="10" fill="#ffdcaf"/>
        </svg>)}
        <button aria-label="Yopish" className="absolute right-1 top-1 p-3" onClick={()=>dialog.current?.close()}><X size={20}/></button>
        <img className="mx-auto" src="/sofia-wordmark.svg" alt="SOFIA FLOWERS" width="128" height="52"/>
        <h2 className="font-serif text-[32px] leading-tight mt-3">Obuna bo‘ling</h2>
        <p className="text-sm mt-1">40 000 so‘mgacha chegirma oling</p>
      </div>
      <div className="p-4">
      {(['instagram','telegram'] as const).map(k=>
        <div key={k} className="sfOffer rounded-2xl bg-white border border-rose-100 p-3 mb-2">
          <a href={links[k]} target="_blank" rel="noopener noreferrer" onClick={()=>mark({...opened,[k]:true})}>
            <span className="sfIcon" style={{background:k==='instagram'?'linear-gradient(35deg,#f79738,#db256c,#7f3de1)':'linear-gradient(45deg,#0978be,#3cb9ed)'}}>{k==='instagram'?<Instagram/>:<Send size={21}/>}</span>
            <span><strong className="block">{k==='instagram'?'Instagram':'Telegram'}</strong>
              <span className="text-xs">{status?.[k]?'✓ Tasdiqlangan':'+20 000 ball'}</span></span>
            <span className="sfAction" style={{background:k==='instagram'?'#a52353':'#086ca3'}}>{status?.[k]?'Ochish':'Obuna ↗'}</span>
          </a>
          {!status?.[k] && <div className="text-sm">
            {opened[k] && status && ((k==='telegram'?status.bot:status.ig)?<div className="mt-2">
              <button className="font-mono select-all" onClick={()=>navigator.clipboard?.writeText(status.code)}> {status.code} </button>
              <p>Kodni nusxalab <a className="underline" target="_blank" rel="noopener noreferrer" href={k==='telegram'?'https://t.me/'+status.bot:links.instagram}>{k==='telegram'?'botga':'Instagram Direct’ga'}</a> yuboring.</p>
              <button disabled={busy} className="font-bold p-2" onClick={()=>submit(k,{code:status.code})}>Obunani tekshirish</button>
            </div>:<p>Avtomatik tekshiruv hali ulanmagan.</p>)}
          </div>}
        </div>)}
      <p className="text-xs mb-3 leading-relaxed">Obunadan chiqsangiz, tegishli ball va ishlatilmagan chegirma bekor bo‘ladi.</p>
      {!status?.ig && !status?.bot && <p className="text-xs mb-3">Obuna bonuslari tekshiruv yoqilgach beriladi.</p>}
      <div className="rounded-2xl bg-[#f7e6e8] py-4 px-3 mb-3">
        <h3 className="font-serif text-2xl">🐦 Gulzor parvozi</h3>
        <p className="text-sm my-2">Har 4 ta to‘siq uchun 1 ball. 100 ta to‘siqdan keyin faqat rekord oshadi. Har 15 kunda kamida 4 ta to‘siqdan o‘tgan birinchi parvoz uchun 25 ballgacha beriladi.</p>
        {status && <><p className="text-sm mb-2">{status.resetAt?'Kartochkaga yozildi · '+number(status.periodPoints)+' ball':'Bonus ochiq'}</p>
          {!!status.resetAt && <p className="text-xs mb-3">Keyingi bonus · {new Date(status.resetAt).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</p>}
          <button className={primary} disabled={busy} onClick={()=>submit('start')}>O‘ynash</button></>}
      </div>
      <p role="status" className="text-sm mb-2">{busy?'Kuting…':msg}</p>
      {guest && <button className={primary} onClick={()=>{dialog.current?.close();login();}}>{customerAuth?'Ball olish uchun kirish':'Kabinetga o‘tish'}</button>}
      <button className="pt-4 text-sm underline" onClick={()=>dialog.current?.close()}>Davom etish</button></div>
    </div>}
  </dialog>;
}

function Garden({run,finish,remaining}:{run:Run;remaining:number;finish:(frames:number,taps:number[],score:number)=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const stop=useRef(()=>{});
  useEffect(()=>{
    const board=canvas.current!, ctx=board.getContext('2d')!, game=flight(run.seed);
    ctx.setTransform(2,0,0,2,0,0);
    const taps:number[]=[];
    let start=0, raf=0, done=false;
    function end(){
      if(done)return;
      done=true; cancelAnimationFrame(raf);
      // Only the opening segment can earn points. Longer flights still count for records.
      const frames=Math.max(1,Math.min(10200,game.state.frame));
      finish(frames,taps.filter(t=>t<frames),game.state.score);
    }
    stop.current=end;
    function draw(){
      const {y,gates,score,frame,speed,distance,level}=game.state;
      const sky=ctx.createLinearGradient(0,0,0,380);
      sky.addColorStop(0,['#7ecedb','#8ac2eb','#f2a1a7','#ac91ce','#485393'][level-1]);
      sky.addColorStop(.78,'#fff0ca');sky.addColorStop(1,'#f8c9aa');
      ctx.fillStyle=sky;ctx.fillRect(0,0,320,380);
      ctx.textAlign='center';ctx.textBaseline='middle';
      oval(232,90,42,42,'#fff8d4bb');
      for(let i=0;i<5;i++){
        const x=((i*115-distance*.12)%575+575)%575-80,h=70+(i*53)%128;
        oval(x,h,40,8,'#ffffff88');oval(x+6,h-6,20,12,'#ffffff88');
      }
      for(let layer=0;layer<2;layer++)for(let i=0;i<8;i++){
        const x=i*80-(distance*(.18+.2*layer))%80;
        oval(x,370+layer*32,95,70+15*Math.sin(i*2+Math.floor(distance*(.18+.2*layer)/80)*2),layer?'#548e82':'#93bb99');
      }
      for(const {x,center,half} of gates){
        if(x>345)continue;
        for(const side of [-1,1]){
          ctx.save();ctx.translate(x,center+side*half);ctx.scale(1,side);
          const vine=ctx.createLinearGradient(-16,0,16,0);
          vine.addColorStop(0,'#18514b');vine.addColorStop(.34,'#54a978');vine.addColorStop(1,'#11443e');
          ctx.fillStyle=vine;ctx.fillRect(-16,6,32,380);
          for(let k=38;k<380;k+=30){
            oval(-6,k,7,12,'#b5df8844');oval(7,k+12,6,10,'#09333333');
          }
          ctx.fillStyle='#163f39';ctx.beginPath();ctx.roundRect(-16,0,32,20,5);ctx.fill();
          ctx.fillStyle='#e4ba77';ctx.fillRect(-16,17,32,3);
          ctx.translate(0,11);
          for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);oval(0,6,4,5,i%2?'#fff0c4':'#fb93a4');}
          oval(0,0,5,5,'#b04461');oval(0,0,3,3,'#ffd873');ctx.restore();
        }
      }
      for(let i=1;i<6;i++)oval(58-i*6,y-i*speed*.5+Math.sin(i+frame*.2)*3,3-i*.4,3-i*.4,'#fff8cfaa');
      ctx.save();
      ctx.translate(66,y);ctx.rotate(Math.max(-.42,Math.min(1.1,speed*.14)));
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
      ctx.fillStyle='#143b3cee';ctx.beginPath();ctx.roundRect(10,10,300,31,15);ctx.fill();
      ctx.fillStyle='white';ctx.font='bold 12px sans-serif';
      ctx.fillText(level+'-bosqich',56,26);
      ctx.fillText(score+' ta',152,26);
      ctx.fillStyle='#ffdf90';ctx.fillText(remaining?'+'+number(flightPoints(score))+' ball':'Rekord',254,26);
      if(!frame){
        ctx.fillStyle='#183f43ee';ctx.beginPath();ctx.roundRect(51,240,218,44,22);ctx.fill();
        ctx.fillStyle='white';ctx.font='bold 16px sans-serif';ctx.fillText('Uchish uchun bosing',160,262);
      }
    }
    function tick(now:number){
      const target=Math.floor((now-start)*.06);
      while(game.state.frame<target&&!game.state.over)game.step(taps.at(-1)===game.state.frame);
      draw();
      if(game.state.over){
        ctx.fillStyle=game.state.over && game.state.score<100?'#d3264733':'#fff2ae55';
        ctx.fillRect(0,0,320,380);
        window.setTimeout(end,320);
      }else raf=requestAnimationFrame(tick);
    }
    function tap(){
      if(done||game.state.over)return;
      if(!start){start=performance.now();raf=requestAnimationFrame(tick);}
      if(taps.at(-1)!==game.state.frame)taps.push(game.state.frame);
    }
    function key(e:KeyboardEvent){if(e.code==='Space'){e.preventDefault();if(!e.repeat)tap();}}
    draw();board.addEventListener('pointerdown',tap);window.addEventListener('keydown',key);
    return ()=>{done=true;cancelAnimationFrame(raf);board.removeEventListener('pointerdown',tap);window.removeEventListener('keydown',key);};
  },[run]);
  return <div className="p-3 text-center">
    <canvas ref={canvas} width={640} height={760} style={{width:'min(100%,55dvh)',margin:'auto',touchAction:'none',borderRadius:18,background:'linear-gradient(#cfeee9,#fff4d8 70%,#e2eac9)'}}/>
    <p className="text-sm my-3">Ekranni yoki probelni bosing. Har 5 ta to‘siqdan so‘ng tezlik oshadi.</p>
    <button className={primary} onClick={()=>stop.current()}>Yakunlash va saqlash</button>
  </div>;
}
