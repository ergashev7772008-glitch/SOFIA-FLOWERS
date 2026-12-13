import {useEffect, useState} from 'react';
import type {User} from '@supabase/supabase-js';
import {customerAuth as auth, customerHeaders} from '../customerAuth';
import {formatSom} from '../data/catalog';

interface Summary {
  points: number;
  orders: {orderNumber: string; status: string; total: number; points: number}[];
}
export function Account() {
  const [user, setUser] = useState<User | null>(null);
  const [phone, setPhone] = useState('+998');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  useEffect(() => {
    const listener = auth?.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => listener?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let mounted = true;
    setSummary(null);
    if (!user) return;
    async function refresh() {
      try {
        const response = await fetch('/api/account', {headers: await customerHeaders(), cache:'no-store'});
        if (!response.ok) throw new Error('Kabinet yuklanmadi. Qayta urinib ko‘ring.');
        const data: Summary = await response.json();
        if (mounted) {setSummary(data); setMessage('');}
      } catch (e) {if (mounted) setMessage((e as Error).message);}
    }
    void refresh();
    const timer = setInterval(refresh, 15000);
    return () => {mounted = false; clearInterval(timer);};
  }, [user]);
  async function run(action: () => Promise<void>) {
    setBusy(true); setMessage('');
    try {await action();} catch (e) {setMessage((e as Error).message);}
    finally {setBusy(false);}
  }
  return <section className="taste-surface mx-auto my-6 max-w-lg rounded-2xl p-6">
    <h1 className="font-display text-3xl">Shaxsiy kabinet</h1>
    <p className="my-3 text-sm">Kabinet orqali berilgan buyurtma yetkazilgach, gullar qiymatining 10% i ball bo‘lib yig‘iladi.</p>
    {user ? <>
      <p>{user.email || user.phone}</p>
      {summary && <><p className="my-4 text-2xl font-semibold">{summary.points.toLocaleString()} ball</p>
        <h2 className="font-bold">Buyurtmalarim</h2>
        {summary.orders.length === 0 && <p>Hali buyurtma yo‘q.</p>}
        {summary.orders.map(o => <p className="border-b py-3" key={o.orderNumber}>{o.orderNumber} · {o.status}<br/>{formatSom(o.total)} · +{o.points} ball</p>)}</>}
      <button disabled={busy} className="mt-4 underline" onClick={() => run(async () => {const {error} = await auth!.signOut(); if (error) throw error; setSent(false); setCode('');})}>Chiqish</button>
    </> : !auth ? <p>Kabinetga kirish xizmati hali ulanmagan.</p> :
      <fieldset disabled={busy} className="grid gap-3">
        <button className="rounded-xl border bg-white p-3" onClick={() => run(async () => {
          const {error} = await auth.signInWithOAuth({provider:'google', options:{redirectTo:location.origin + '/?kabinet=1'}});
          if (error) throw error;
        })}>Google orqali kirish</button>
        <form className="grid gap-3" onSubmit={e => {e.preventDefault(); void run(async () => {
          const number = phone.replace(/[\s()-]/g, '');
          if (!/^\+[1-9]\d{7,14}$/.test(number)) throw new Error('Raqamni mamlakat kodi bilan kiriting.');
          const {error} = sent ? await auth.verifyOtp({phone:number, token:code, type:'sms'}) : await auth.signInWithOtp({phone:number});
          if (error) throw error;
          if (!sent) {setSent(true); setMessage('SMS orqali yuborilgan kodni kiriting.');}
        });}}>
          <label>Telefon raqami<input type="tel" required readOnly={sent} autoComplete="tel" className="block w-full rounded-xl border p-3" value={phone} onChange={e => setPhone(e.target.value)}/></label>
          {sent && <label>SMS kodi<input required autoComplete="one-time-code" inputMode="numeric" className="block w-full rounded-xl border p-3" value={code} onChange={e => setCode(e.target.value)}/></label>}
          <button className="rounded-xl bg-[#DF1B62] p-3 text-white">{sent ? 'Kodni tasdiqlash' : 'SMS kod olish'}</button>
          {sent && <button type="button" onClick={() => {setSent(false);setCode('');}}>Raqamni o‘zgartirish yoki yangi kod olish</button>}
        </form>
      </fieldset>}
    <p role="status" className="mt-3 text-sm">{message}</p>
  </section>;
}
