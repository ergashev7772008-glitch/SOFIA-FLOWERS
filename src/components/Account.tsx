import {tr} from '../locale';
import {Gift, Share2, Flower2, LogOut, ShoppingBag, ArrowRight, Smartphone} from 'lucide-react';
import bouquet from '../assets/images/bouquet_velvet_roses_1796546181970.jpg';
import {useEffect, useState} from 'react';
import type {User} from '@supabase/supabase-js';
import {customerAuth as auth, customerHeaders, phoneSignInEnabled} from '../customerAuth';
import {formatSom,type BouquetProduct,type BouquetSizeOption} from '../data/catalog';

interface Summary {
  invite:string;
  referrals:number;
  gamePoints:number;
  nextBonus:number;
  points: number;
  orders: {paid:number;pickup:boolean;slot:string;orderNumber: string; status: string; total: number; points: number}[];
}
const pointsText = (value: number) => value.toLocaleString('uz-UZ');
const press =
  'cursor-pointer transition motion-safe:hover:-translate-y-0.5 active:scale-[.98] disabled:cursor-wait disabled:opacity-60';
export function Account({onShop,products,onBonus,onBuy}: {products:BouquetProduct[];onBonus:()=>void;onBuy:(p:BouquetProduct,s:BouquetSizeOption)=>void;onShop: () => void}) {
  const [user, setUser] = useState<User | null>(null);
  const [phone, setPhone] = useState('+998');
  const [phoneEnabled, setPhoneEnabled] = useState(false);
  useEffect(() => {
    if (user) return;
    const controller = new AbortController();
    phoneSignInEnabled(controller.signal)
      .then(setPhoneEnabled)
      .catch(() => {
        if (!controller.signal.aborted) setPhoneEnabled(false);
      });
    return () => controller.abort();
  }, [user]);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  useEffect(() => {
    const listener = auth?.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session) {
        setSent(false);
        setCode('');
        setMessage('');
      }
    });
    return () => listener?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let mounted = true;
    setSummary(null);
    if (!user) return;
    async function refresh() {
      if(document.hidden)return;
      try {
        const response = await fetch('/api/account', {headers: await customerHeaders(), cache: 'no-store'});
        if (!response.ok) throw new Error(tr("Kabinet yuklanmadi. Qayta urinib ko‘ring."));
        const data: Summary = await response.json();
        if (mounted) {
          setSummary(data);
          setMessage('');
        }
      } catch (e) {
        if (mounted) {setSummary(null);setMessage((e as Error).message);}
      }
    }
    void refresh();
    window.addEventListener('refresh-points',refresh);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    const timer = setInterval(refresh, 15000);
    return () => {
      mounted = false;
      window.removeEventListener('refresh-points',refresh);window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);clearInterval(timer);
    };
  }, [user]);
  const [goal,setGoal]=useState('');
  const [feedback,report]=useState('');
  const key=user?'sofia.goal.'+user.id:'';
  useEffect(()=>{report('');setGoal('');try{if(key)setGoal(localStorage.getItem(key)||'')}catch{}},[key]);
  const options=products.flatMap(product=>product.sizes.filter(size=>size.price>0).map(size=>({product,size,id:JSON.stringify([product.id,size.id])}))).sort((a,b)=>a.size.price-b.size.price);
  const chosen=options.find(o=>o.id===goal)||options[0];
  const remaining=chosen?Math.max(0,chosen.size.price-(summary?.points||0)):0;
  const ru=typeof document!=='undefined'&&document.documentElement.lang==='ru';
  const t=(uz:string,rus:string)=>ru?rus:uz;
  async function invite(){
    if(!summary?.invite)return;
    const url=location.origin+'/?ref='+encodeURIComponent(summary.invite);
    report('');
    try{
      if(navigator.share)await navigator.share({title:'SOFIA FLOWERS',url});
      else {await navigator.clipboard.writeText(url);report(t('Havola nusxalandi','Ссылка скопирована'))}
    }catch(e){if((e as Error).name!=='AbortError')report(url)}
  }
  const name = user?.user_metadata?.full_name;
  const contact = user?.email || user?.phone;
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sf-profile mx-auto max-w-2xl px-3 py-5 sm:py-9">
      <div className="taste-surface overflow-hidden rounded-[28px]">
        <div className="flex items-center justify-between gap-3 p-5 sm:px-8">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{user && typeof name==="string" && name.trim()? t("Salom, ","Привет, ")+name.trim().split(/\s/)[0]:tr("Shaxsiy kabinet")}</h1>
            {user && (
              <p className="mt-1 break-words text-sm text-taupe">
                
                {contact}
              </p>
            )}
          </div>
          {user && (
            <button
              className={press + ' flex shrink-0 items-center gap-1.5 py-3 text-sm text-taupe hover:text-ink'}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const {error} = await auth!.signOut();
                  if (error) throw error;
                  setMessage('');
                  setPhone('+998');
                })
              }
            >
              <LogOut size={16} />{tr(" Chiqish ")}</button>
          )}
        </div>
        <div className="sf-points group relative isolate mx-3 overflow-hidden rounded-[21px] bg-[#491325] text-white sm:mx-5">
          <img
            src={typeof bouquet === 'string' ? bouquet : bouquet.src}
            alt=""
            className="absolute inset-y-0 right-0 -z-20 h-full w-[56%] object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#491325_44%,rgba(73,19,37,.9)_54%,transparent_95%)]" />
          <div className="p-5 sm:p-8">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-100">
              <Flower2 size={19}/> SOFIA FLOWERS
            </div>
            <div className="my-4 font-display text-4xl font-semibold tabular-nums sm:text-6xl">
              {user ? (summary ? pointsText(summary.points) : '—') : '10%'} <span className="text-xl">{user?tr('ball'):tr('bonus')}</span>
            </div>
            <p className="max-w-[72%] text-sm text-rose-50">{user?t('1 ball = 1 so‘m. Yetkazish alohida to‘lanadi.','1 балл = 1 сум. Доставка оплачивается отдельно.'):t('Gul xarid qiling, ball yig‘ing va keyingi guldastani ball bilan oling.','Копите баллы за покупки и оплачивайте ими следующий букет.')}</p>
          </div>
        </div>
        <div className="px-4 pb-6 sm:px-7">
          {!user&&<h2 className="mt-6 mb-3 text-xl font-semibold">{t('Kabinetga kirish','Войти в кабинет')}</h2>}
          {user&&summary&&<>
            {chosen&&<div className="sf-wish">
              <img src={chosen.product.image} alt=""/>
              <div className="min-w-0">
                <label htmlFor="flower-goal">{t('Orzuyimdagi guldasta','Букет мечты')}</label>
                <select id="flower-goal" value={chosen.id} onChange={e=>{setGoal(e.target.value);try{localStorage.setItem(key,e.target.value)}catch{}}}>
                  {options.map(({product,size,id})=><option value={id} key={id}>{tr(product.name)} · {tr(size.label)} · {formatSom(size.price)}</option>)}
                </select>
                <strong>{formatSom(chosen.size.price)}</strong>
              </div>
              <div className="col-span-2" aria-live="polite">
                <progress aria-label={t('Yig‘ilgan ball','Накоплено баллов')} value={Math.min(chosen.size.price,Math.max(0,summary.points))} max={chosen.size.price}/>
                {remaining?t('Yana '+pointsText(remaining)+' ball kerak','Осталось '+pointsText(remaining)+' балл.'):t('Guldastaga ballingiz yetadi!','Баллов хватит на букет!')}
              </div>
              <button className="col-span-2" onClick={()=>onBuy(chosen.product,chosen.size)}><ShoppingBag size={17}/>{t('Savatga qo‘shish','В корзину')}</button>
            </div>}
            <div className="sf-shortcuts">
              <button onClick={onBonus}><Gift size={21}/>{t('Ball yig‘ish','Копить баллы')}<small>{t('O‘yin va obunalar','Игра и подписки')}</small></button>
              <button disabled={!summary.invite} onClick={invite}><Share2 size={20}/>{t('Do‘st taklif qilish','Пригласить друга')}<small>+5 000 {tr('ball')}</small></button>
            </div>
            <p role="status" className="break-all font-semibold select-all">{feedback}</p>
            <p className="text-xs leading-5 text-taupe">{tr('Do‘stingiz havola orqali kirib, o‘z hisobidan bergan ilk buyurtmasi yetkazilgach, sizga ball beriladi.')}</p>
            <details className="my-5 border-y border-pearl-border py-3 text-sm">
              <summary className="cursor-pointer py-1 font-semibold">{t('Ballar qanday yig‘iladi?','Как накопить баллы?')}</summary>
              <p className="my-2">{tr("Buyurtma yetkazilgach, gullar qiymatining 10 foizi ball bo‘lib qo‘shiladi.")}</p>
              <p>{tr('Takliflar')} · {pointsText(summary.referrals)} {tr('ball')}</p>
              <p>{tr("O‘yindan jami ")}{pointsText(summary.gamePoints)}{tr(" ball")}</p>
              <p>{summary.nextBonus ? tr("Keyingi bonus · ")+new Date(summary.nextBonus).toLocaleString(ru?'ru-RU':'uz-UZ',{timeZone:'Asia/Tashkent',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : tr("O‘yin bonusi hozir ochiq")}</p>
            </details>
          </>}
          {user ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold sm:text-3xl">{tr("Buyurtmalarim")}</h2>
                {summary && <span className="text-sm text-taupe">{summary.orders.length}{tr(" ta")}</span>}
              </div>
              {!summary && !message && (
                <p role="status" className="mt-4 motion-safe:animate-pulse">{tr(" Ballar va buyurtmalar yuklanmoqda… ")}</p>
              )}
              {summary?.orders.length === 0 && (
                <div className="mt-5 border-t border-pearl-border pt-5">
                  <p className="text-sm text-taupe">{tr("Hali buyurtma yo‘q.")}</p>
                  <button
                    onClick={onShop}
                    className={
                      press +
                      ' mt-4 flex items-center gap-2 rounded-full bg-[#77354D] px-5 py-3 text-sm font-semibold text-white'
                    }
                  >{tr(" Gullarni tanlash ")}<ArrowRight size={16} />
                  </button>
                </div>
              )}
              <ul className="mt-2 divide-y divide-pearl-border">
                {summary?.orders.map((o) => (
                  <li
                    key={o.orderNumber}
                    className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm tabular-nums"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ShoppingBag className="hidden text-[#77354D] sm:block" size={19} />
                      <div className="min-w-0">
                        <strong className="break-all">{o.orderNumber}</strong>
                        <p className={"mt-1 text-xs font-semibold "+(o.status==="Bekor qilindi"?"text-red-800":"text-emerald-800")}>{o.pickup&&o.status==='Yetkazib berildi'?tr('Topshirildi'):tr(o.status)}</p>
                        <p className="mt-1 text-xs">{tr(o.pickup?'Do‘kondan olib ketish':'Yetkazib berish')} · {tr(o.slot)}</p>
                        {o.paid>0&&<p className="mt-1 text-xs text-emerald-800">{tr('To‘langan')} · {formatSom(o.paid)}</p>}
                      </div>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="font-medium">{formatSom(o.total)}</p>
                      {o.points > 0 && (
                        <p className="mt-1 inline-block rounded-full bg-[#F6E9EC] px-2.5 py-1 text-xs font-bold text-[#92133e]">
                          +{pointsText(o.points)}{tr(" ball ")}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : !auth ? (
            <p>{tr("Kabinetga kirish xizmati hali ulanmagan.")}</p>
          ) : (
            <fieldset disabled={busy} className="grid gap-3">
              <button
                className={
                  press +
                  ' flex items-center justify-center gap-3 rounded-xl bg-ink p-3.5 font-semibold text-white'
                }
                onClick={() =>
                  run(async () => {
                    const {error} = await auth.signInWithOAuth({
                      provider: 'google',
                      options: {redirectTo: location.origin + '/?kabinet=1'},
                    });
                    if (error) throw error;
                  })
                }
              >
                <img alt="" src="/google-signin.png" className="size-6 rounded-full bg-white p-0.5" />{tr(" Google orqali kirish ")}</button>
              {phoneEnabled && (
                <>
                  <div className="my-2 flex items-center gap-3 text-xs text-taupe">
                    <hr className="grow border-pearl-border" />{tr(" yoki ")}<hr className="grow border-pearl-border" />
                  </div>
                  <form
                    className="grid gap-3 text-sm font-medium"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(async () => {
                        const number = phone.replace(/[\s()-]/g, '');
                        if (!/^\+[1-9]\d{7,14}$/.test(number))
                          throw new Error(tr("Raqamni mamlakat kodi bilan kiriting."));
                        const {error} = sent
                          ? await auth.verifyOtp({phone: number, token: code, type: 'sms'})
                          : await auth.signInWithOtp({phone: number});
                        if (error) throw error;
                        if (!sent) {
                          setSent(true);
                          setMessage(tr("SMS orqali yuborilgan kodni kiriting."));
                        }
                      });
                    }}
                  >
                    <label>{tr(" Telefon raqami ")}<input
                        type="tel"
                        required
                        readOnly={sent}
                        autoComplete="tel"
                        className="mt-2 block w-full rounded-xl border border-pearl-border bg-white p-3 text-base focus:outline-hotpink"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </label>
                    {sent && (
                      <label>{tr(" SMS kodi ")}<input
                          required
                          autoComplete="one-time-code"
                          inputMode="numeric"
                          className="mt-2 block w-full rounded-xl border border-pearl-border bg-white p-3 text-base focus:outline-hotpink"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                        />
                      </label>
                    )}
                    <button
                      className={
                        press +
                        ' flex items-center justify-center gap-2 rounded-xl bg-[#77354D] p-3.5 text-base font-semibold text-white'
                      }
                    >
                      <Smartphone size={17} />
                      {sent ? tr("Kodni tasdiqlash") : tr("SMS kod olish")}
                    </button>
                    {sent && (
                      <button
                        type="button"
                        onClick={() => {
                          setSent(false);
                          setCode('');
                        }}
                      >{tr(" Raqamni o‘zgartirish yoki yangi kod olish ")}</button>
                    )}
                  </form>
                </>
              )}
            </fieldset>
          )}
          {!user&&<button className="mx-auto mt-5 flex items-center gap-2 py-2 text-sm font-semibold" onClick={onBonus}><Gift size={17}/>{t("Bonuslar va o‘yin","Бонусы и игра")}</button>}
          <p role="status" className="mt-3 text-sm empty:hidden">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}

