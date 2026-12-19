import {tr} from '../locale';
import {limit,flightPoints} from '../rewards';
import {useEffect,useRef,useState} from 'react';
import {Instagram,Send,ChevronDown,Play,Users,Flower2,Share2,ArrowRight,Copy} from 'lucide-react';
import {customerHeaders} from '../customerAuth';
import {flight} from '../flight';

type Social = 'instagram'|'telegram';
type Run = {id:string;seed:number};
type Status = {connected:Social[];pending:Social[];discountCount:number;periodPoints:number;resetAt:number;code:string;bot?:string;ig:boolean;game:number;instagram?:boolean;telegram?:boolean;run?:Run;added:number};
const number = (n:number)=>n.toLocaleString('uz-UZ');
const nextDate=(ms:number)=>new Date(ms).toLocaleString(document.documentElement.lang==='ru'?'ru-RU':'uz-UZ',{timeZone:'Asia/Tashkent',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const primary = 'block w-full rounded-2xl bg-[#77354D] text-white py-3 font-semibold';
async function request(action:string,data={}) {
  const res=await fetch('/api/rewards',{method:'POST',headers:{...await customerHeaders(),'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
  if (!res.ok) throw Error(String(res.status));
  return await res.json() as Status;
}

export function Promo({login,shop}:{login:()=>void;shop:()=>void}) {
  const [panel,changePanel]=useState('');
  const t=(uz:string,ru:string)=>typeof document!=='undefined'&&document.documentElement.lang==='ru'?ru:uz;
  const [info,update]=useState<{points:number;social:number;used:number;invite:string;referrals:number;orders:{points:number}[]}|null>(null);
  const [copy,copied]=useState('');
  async function invite(){
    if(!info)return;
    const url=location.origin+'/?ref='+info.invite;
    try{
      if(navigator.share) await navigator.share({title:'SOFIA FLOWERS',url});
      else {await navigator.clipboard.writeText(url);copied(tr("Havola nusxalandi"))}
    }catch(e){if((e as Error).name!=='AbortError')copied(url)}
  }
  const links={instagram:'https://www.instagram.com/sofiafloweers/',telegram:'https://t.me/sofia_flowerss'};
  const [status,set]=useState<Status|null>(null);
  const [round,summary]=useState<number|null>(null);
  const [best,record]=useState(0);
  const [run,play]=useState<Run|null>(null);
  const [busy,wait]=useState(false);
  const [msg,say]=useState('');
  const [config,configure]=useState<Partial<Record<Social,boolean>>>({});
  const [guest,setGuest]=useState(true);
  useEffect(()=>{
    let live=true,loading=false;
    async function refresh(){
      if(loading||document.hidden || document.querySelector('.sfWelcome canvas'))return;
      loading=true;
      try{
        const headers=await customerHeaders();
        if(!live)return;
        setGuest(!headers.Authorization);
        if(!headers.Authorization){
          set(null);update(null);
          const cfg=await fetch('/api/rewards/config',{cache:'no-store'});
          if(cfg.ok){const data=await cfg.json();if(live)configure(data)}
          return;
        }
        const state=await request('status',{link:panel});
        if(live)set(state);
        const res=await fetch('/api/account',{headers,cache:'no-store'});
        if(!res.ok)throw Error();
        const account=await res.json();
        if(live)update(account);
      }catch{if(live){update(null);set(null);say(tr("Kabinetni qayta oching."))}}finally{loading=false}
    }
    void refresh();
    const timer=setInterval(refresh,panel==='telegram'||panel==='instagram'?15000:30000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);window.removeEventListener('focus',refresh)};
  },[panel]);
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
      if(action!=='start')void customerHeaders().then(headers=>fetch('/api/account',{headers,cache:'no-store'})).then(res=>res.ok?res.json():null).then(data=>{if(data)update(data)}).catch(()=>{});
      if(action==='start') {changePanel('');summary(null);play(result.run!);window.scrollTo(0,0);}
      else {
        say(result.added?'+'+number(result.added)+tr(" ball kartochkangizga qo‘shildi!"):action==='finish' && result.resetAt?tr("Rekord uchun parvoz. Bu davr bonusi allaqachon olingan."):action==='finish'?tr("1 000 ball uchun kamida 4 ta to‘siqdan o‘ting."):tr("Yana urinib ko‘ring."));
        window.dispatchEvent(new Event('refresh-points'));
      }
    } catch (e) {
      const error=(e as Error).message;
      say(error==='422'?tr("Obuna aniqlanmadi. Kodni yuboring va qayta tekshiring."):error==='409'?tr("Bu hisob avval bog‘langan yoki holat o‘zgargan."):tr("Bonus saqlanmadi. Kabinetdan qayta oching."));
    }
    finally {wait(false);}
  }
  const purchases=info?.orders.reduce((sum,o)=>sum+o.points,0)??0;
  const social=info?.social??0;
  const total=info?.points??0;
  return <section className="sfWelcome mx-auto mt-4 max-w-lg rounded-3xl overflow-hidden bg-[#fff9f3] text-[#491325]">
    {run?<Garden run={run} remaining={status?.resetAt?0:limit} finish={(frames,taps,score)=>{
      summary(score);play(null);
      let high=Math.max(best,score);
      try{high=Math.max(high,Number(localStorage.sfFlightBest)||0);localStorage.sfFlightBest=String(high);}catch{}
      record(high);void submit('finish',{run:run.id,frames,taps});}}/>:
    round!==null?<div className="text-center p-6 bg-gradient-to-b from-rose-50 to-white">
      <p className="text-xs tracking-widest">{tr("GULZOR PARVOZI")}</p>
      <h2 className="text-3xl font-serif my-4">{round>=100?tr("Mukammal parvoz!"):tr("Parvoz yakunlandi")}</h2>
      <div className="text-5xl font-bold">{round}</div>
      <p className="mt-2">{tr("To‘siqlar · Rekord ")}{best}</p>
      <p className="my-4 text-sm" role="status">{busy?tr("Kuting…"):msg}</p>
      {status && <button disabled={busy} className={primary} onClick={()=>submit('start')}>{tr("Qayta o‘ynash")}</button>}
      {status?.resetAt ? <p className="text-xs mt-3">{tr("Keyingi bonus · ")}{nextDate(status.resetAt)}</p> : null}
      <button disabled={busy} className="mt-4 underline" onClick={()=>{summary(null);say('');}}>{tr("Bonuslarga qaytish")}</button>
    </div>:<div className="club">
      <style>{`
        .club{background:#fffaf6;color:#47162a;font-size:14px;line-height:1.5}
        .club-top{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(118deg,#681b39,#933e5d);padding:22px;color:#fff7f2}
        .club-top>svg{position:absolute;z-index:-1;right:-34px;top:-20px;width:170px;color:#ffc9ad;opacity:.58}
        .club-top h1,.club-game h2,.club-list h2{font:600 26px/1.12 Georgia,serif;letter-spacing:-.025em}
        .club-top h1{max-width:80%;margin:7px 0 12px;font-size:clamp(26px,6vw,34px)}
        .club-top p{max-width:76%;margin-bottom:14px}
        .club-kicker{font-size:11px;font-weight:700;letter-spacing:.15em;color:#ffdfd2}
        .club button,.club a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:24px;font-weight:650;padding:9px 16px;line-height:1.3}
        .club button:disabled{opacity:.6}
        .club .cream{background:#fff3e4;color:#641835}
        .club .wine{background:#762646;color:white}
        .club .outline{border:1px solid #d8b1bf;background:white;color:#772449}
        .club .receipt{border-top:1px solid #ffffff47;padding-top:10px}
        .club summary{cursor:pointer;font-weight:600;padding:6px 0}
        .club dl>div{display:flex;justify-content:space-between;padding-top:5px}
        .club dd{font-weight:700;font-variant-numeric:tabular-nums}
        .club-list{padding:16px}
        .club-list h2{font-size:23px;margin:5px 0 12px}
        .club-row{border-bottom:1px solid #eadbd8}
        .club-toggle{width:100%;text-align:left;padding:14px 0!important;display:grid!important;grid-template-columns:42px minmax(0,1fr) 18px;border-radius:10px!important;column-gap:12px!important}
        .club-toggle strong,.club-toggle small{display:block}
        .club-toggle strong{font-size:15px}
        .club-toggle small{font-size:13px;margin-top:4px;color:#8e3151;font-weight:600}
        .club-toggle[aria-expanded=true]>svg{rotate:180deg}
        .club-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:15px;color:white}
        .club-body{padding:0 3px 16px;color:#674554}
        .club-body p{margin-bottom:10px}
        .club-body a,.club-body button{margin:0 4px 6px 0}
        .club-game{position:relative;overflow:hidden;isolation:isolate;padding:18px;margin:0 0 22px;border-radius:20px;background:linear-gradient(115deg,#fae6ea,#f4ceda)}
        .club-game h2{margin:0 0 6px;max-width:74%}
        .club-game p{max-width:72%;margin-bottom:12px}
        .club-game>svg{position:absolute;right:4%;top:20px;z-index:-1;width:24%;height:auto}
        .club-game details{margin-top:5px;font-size:13px}
        .club-note{font-size:13px;background:#f8e8ea;border-radius:12px;padding:10px;margin-top:8px}
        @media(prefers-reduced-motion:no-preference){
          .club-body,.club-game details[open] div{animation:clubIn .22s ease-out}
          .club-toggle>svg{transition:rotate .24s ease}
          .club-game>svg{animation:birdUp 1.9s ease-in-out 2 alternate}
          @keyframes clubIn{from{opacity:0;transform:translateY(-5px)}}
          @keyframes birdUp{to{transform:translateY(6px) rotate(5deg)}}
        }
      `}</style>
      <div className="club-top">
        <svg viewBox="0 0 160 160" fill="none" aria-hidden="true">
          {Array.from({length:16},(_,i)=><ellipse key={i} cx="80" cy="47" rx="13" ry="37" transform={'rotate('+i*22.5+' 80 80)'} stroke="currentColor"/>)}
          <circle cx="80" cy="80" r="13" fill="#ffd69c"/>
        </svg>
        <span className="club-kicker">SOFIA · {t('BONUSLAR','БОНУСЫ')}</span>
        {guest?<>
          <h1>{t('Ball yig‘ing','Копите баллы')}</h1>
          <p>{t('Ballar hisobingizga yozilishi uchun avval kiring.','Войдите, чтобы баллы зачислялись на ваш счёт.')}</p>
          <button className="cream" onClick={login}>{t('Hisobga kirish','Войти')} <ArrowRight size={17}/></button>
        </>:status&&info?<>
          <h1 aria-live="polite">{number(total)} {tr('ball')}</h1>
          <p>{tr('1 ball = 1 so‘m. Yetkazish haqi alohida.')}</p>
          <details className="receipt">
            <summary>{t('Ballar qayerdan keldi?','За что начислены баллы?')}</summary>
            <dl>{[[tr('Xaridlar'),purchases],[tr('Takliflar'),info.referrals],[tr('Obunalar'),social],[tr('O‘yin'),status.game],[t('Ishlatilgan asosiy ballar','Списано основных баллов'),-info.used]].map(([label,n])=>
              <div key={label}><dt>{label}</dt><dd>{number(Number(n))}</dd></div>)}</dl>
          </details>
        </>:<h1>{msg||tr('Kuting…')}</h1>}
      </div>
      <div className="club-list">
        <div className="club-game">
          <svg viewBox="0 0 110 112" aria-hidden="true">
            <circle cx="58" cy="55" r="45" fill="#fff8ec"/>
            <path d="M4 50Q23 47 40 39Q75 23 91 52Q77 90 41 76L21 87L24 68Z" fill="#9e3055"/>
            <path d="M67 54Q81 46 91 52Q82 80 52 78Z" fill="#ff9c87"/>
            <path d="M61 53Q40 12 9 20Q21 60 61 53" fill="#ec6682"/>
            <path d="M89 48L108 55L89 59Z" fill="#cf8529"/>
            <circle cx="78" cy="45" r="4" fill="#311126"/>
            <path d="M22 37Q34 48 49 48" fill="none" stroke="#ffc5c0" strokeWidth="3"/>
            <path d="M84 4L87 12L95 15L87 18L84 26L81 18L73 15L81 12Z" fill="#d89032"/>
          </svg>
          <h2>{t('Gulzor parvozi','Полёт над цветами')}</h2>
          <p>{status?.resetAt?t('Rekord uchun o‘ynang','Играйте на рекорд'):t('Har 4 ta to‘siq uchun 1 000 ball. Jami 25 000 ballgacha.','1 000 баллов за каждые 4 препятствия. До 25 000 баллов.')}</p>
          <button className="wine" disabled={busy||(!guest&&!status)} onClick={guest?login:()=>{changePanel('');void submit('start')}}><Play size={16} fill="currentColor"/>{guest?t('Kirib o‘ynash','Войти и играть'):tr('O‘ynash')}</button>
          {!!status?.resetAt&&<div className="mt-2">{tr('Keyingi bonus · ')}{nextDate(status.resetAt)}</div>}
          <details><summary>{t('Qanday o‘ynaladi?','Как играть?')}</summary><div>{t('Ekranga bosib qushni uchiring. Har 15 kunda kamida 4 ta to‘siqdan o‘tgan birinchi parvozingizga ball beriladi.','Касайтесь экрана, чтобы птица взлетала. Раз в 15 дней баллы начисляются за первый полёт с 4 и более препятствиями.')}</div></details>
          {(!panel||!status)&&msg&&<div role="status">{msg}</div>}
        </div>
        <h2>{t('Yana qanday ball olaman?','Как ещё получить баллы?')}</h2>
        {(['instagram','telegram','invite','order'] as const).map(k=>{
          const isSocial=k==='instagram'||k==='telegram';
          const confirmed=isSocial&&status?.[k];
          const active=guest&&isSocial?config[k]:k==='telegram'?status?.bot:status?.ig;
          const pending=isSocial&&status?.pending.includes(k);
          const connected=isSocial&&status?.connected.includes(k);
          const Icon={instagram:Instagram,telegram:Send,invite:Users,order:Flower2}[k];
          const title={instagram:'Instagram',telegram:'Telegram',invite:t('Do‘st taklif qilish','Пригласить друга'),order:t('Gul xarid qilish','Купить цветы')}[k];
          const tint={instagram:'linear-gradient(45deg,#e67836,#ca2264,#8334bd)',telegram:'#137bb0',invite:'#89416c',order:'#317962'}[k];
          const reward=k==='order'?t('Xarid qiymatining 10 foizi ball bo‘ladi','10% от покупки баллами'):k==='invite'?t('+5 000 ball','+5 000 балл.'):confirmed?tr('✓ Tasdiqlangan'):pending?t('Tekshirilmoqda · 0 ball','Проверка · 0 баллов'):!active?t('Tekshiruv ulanmagan','Проверка недоступна'):t('Obuna uchun +20 000 ball','За подписку +20 000 балл.');
          return <div key={k} className="club-row">
            <button className="club-toggle" aria-expanded={panel===k} aria-controls={'task-'+k} onClick={()=>{changePanel(panel===k?'':k);say('');copied('')}}>
              <span className="club-icon" style={{background:tint}}><Icon size={22}/></span>
              <span><strong>{title}</strong><small>{reward}</small></span><ChevronDown size={18}/>
            </button>
            <div hidden={panel!==k} id={'task-'+k} className="club-body">
            {k==='invite'?<>
              <p>{tr('Do‘stingiz havola orqali kirib, o‘z hisobidan bergan ilk buyurtmasi yetkazilgach, sizga ball beriladi.')}</p>
              <button className="wine" disabled={!guest&&!info} onClick={guest?login:invite}>{guest?t('Kirib taklif qilish','Войти и пригласить'):tr('Havolani ulashish')} <Share2 size={16}/></button>
            </>:k==='order'?<>
              <p>{t('Hisobingizdan buyurtma bering. Masalan, 200 000 so‘mlik gullar yetkazilgach, 20 000 ball olasiz. Yetkazish haqi hisobga kirmaydi.','Закажите из своего профиля. За цветы на 200 000 сум после доставки вы получите 20 000 баллов. Стоимость доставки не учитывается.')}</p>
              <button className="wine" onClick={guest?login:shop}>{guest?t('Hisobga kirish','Войти'):tr('Gullarni tanlash')} <ArrowRight size={17}/></button>
            </>:<>
              <p>{!active?tr('Avtomatik tekshiruv hali ulanmagan.'):pending?t('Hozir tasdiqlab bo‘lmadi. Obuna ballari vaqtincha hisoblanmaydi.','Проверка временно недоступна. Баллы за подписку не учитываются.'):confirmed?t('Obuna tasdiqlandi. Obunadan chiqsangiz, qolgan obuna ballari olib tashlanadi.','Подписка подтверждена. При отписке остаток баллов за неё сгорит.'):guest?t('Kiring va obunangizni tasdiqlang.','Войдите и подтвердите подписку.'):connected?t('Obuna faol emas. Qayta obuna bo‘lsangiz, faqat avvalgi qoldiq qaytadi.','Подписка неактивна. При повторной подписке вернётся только остаток.'):t('1. Obuna bo‘ling va shu yerga qayting.','1. Подпишитесь и вернитесь сюда.')}</p>
              {guest&&active?<button className="wine" onClick={login}>{t('Hisobga kirish','Войти')}</button>:<a className="outline" target="_blank" rel="noopener noreferrer" href={links[k]}>{title} ↗</a>}
              {status&&active&&!confirmed&&!connected&&<>
                {k==='instagram'&&<><p>{t('2. Kodni nusxalang va yuboring.','2. Скопируйте и отправьте код.')}</p>
                <button className="outline select-all" onClick={async()=>{try{await navigator.clipboard.writeText(status.code);copied(t('Kod nusxalandi','Код скопирован'))}catch{copied(status.code)}}}><Copy size={16}/>{status.code}</button></>}
                <a className="outline" target="_blank" rel="noopener noreferrer" href={k==='telegram'?'https://t.me/'+status.bot+'?start='+status.code:links.instagram}>{k==='telegram'?t('2. Botda Start bosing','2. Нажмите Start в боте'):'Instagram Direct'} ↗</a>
                <p>{t('Shu sahifaga qayting. Obuna avtomatik tekshiriladi.','Вернитесь сюда. Проверка подписки пройдёт автоматически.')}</p>
              </>}
            </>}
            <div role="status" className="break-all select-all">{copy}</div>
            {msg&&<div className="club-note" role="status">{msg}</div>}
            </div>
          </div>
        })}
        <p className="club-note"><b>{tr('Ball yig‘ing, bepul gul oling!')}</b><br/>{t('Savatda «Ball ishlatish»ni tanlang. Ballar gul narxini to‘liq qoplashi mumkin.','Выберите «Списать баллы» в корзине. Баллами можно оплатить всю стоимость цветов.')} {tr('1 ball = 1 so‘m. Yetkazish haqi alohida.')}</p>
      </div>
    </div>}
  </section>;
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
      ctx.fillText(level+tr('-bosqich'),56,26);
      ctx.fillText(score+tr(' ta'),152,26);
      ctx.fillStyle='#ffdf90';ctx.fillText(remaining?'+'+number(flightPoints(score))+tr(' ball'):tr("Rekord"),254,26,100);
      if(!frame){
        ctx.fillStyle='#183f43ee';ctx.beginPath();ctx.roundRect(51,240,218,44,22);ctx.fill();
        ctx.fillStyle='white';ctx.font='bold 16px sans-serif';ctx.fillText(tr("Uchish uchun bosing"),160,262);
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
    <p className="text-sm my-3">{tr("Ekranni yoki probelni bosing. Har 5 ta to‘siqdan so‘ng tezlik oshadi.")}</p>
    <button className={primary} onClick={()=>stop.current()}>{tr("Yakunlash va saqlash")}</button>
  </div>;
}

