import {useState} from 'react';
import {ArrowDownLeft,ArrowUpRight,Wallet,ShoppingBag,Download,ChevronDown,Search} from 'lucide-react';
import {day,statement,paidByOrder,methods,labels,type Entry,type Kind} from '../finance';
import {formatSom,type FlowerOrder,type OrderStatus} from '../data/catalog';

const money=(n:number)=>n.toLocaleString('ru-RU');
const stamp=(s:string)=>new Date(s).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
const statuses:OrderStatus[]=['Qabul qilindi','Florist tayyorlamoqda',"Kuryer yo'lda",'Yetkazib berildi','Bekor qilindi'];
const cancelled=(o:FlowerOrder)=>o.status===statuses[4];
const completed=(o:FlowerOrder)=>o.status===statuses[3];
const pickup=(o:FlowerOrder)=>o.deliveryMethodId==='pickup';
const sum=(rows:FlowerOrder[],fn:(o:FlowerOrder)=>number)=>rows.reduce((v,o)=>v+fn(o),0);
const gross=(o:FlowerOrder)=>o.items.reduce((s,i)=>s+i.unitPrice*i.quantity,0);
const dateAgo=(n:number)=>day(new Date(Date.now()-86400000*n).toISOString());
type Props={orders:FlowerOrder[];entries:Entry[];auth:string;sync:string;onEntries:(v:Entry[])=>void;
  mode:'overview'|'orders'|'cash';change:(o:FlowerOrder,s:OrderStatus)=>Promise<void>;saving:string;openOrders:()=>void};
function exportJournal(rows:Entry[],orders:FlowerOrder[]){
  const esc=(v:string|number)=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
  const data=[['Vaqt (Toshkent)','Amal','Buyurtma','Usul','Summa (UZS)','Izoh'],...rows.map(e=>[stamp(e.at),labels[e.kind],orders.find(o=>o.id===e.orderId)?.orderNumber??'',e.method,e.amount,e.note])];
  const url=URL.createObjectURL(new Blob(['\uFEFF'+data.map(row=>row.map(esc).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='sofia-'+dateAgo(0)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function Commerce({orders,entries,auth,sync,onEntries,mode,change,saving,openOrders}:Props){
  const [from,start]=useState(''),[to,end]=useState(''),[query,search]=useState(''),[filter,select]=useState('');
  const [limit,more]=useState(20),[kind,choose]=useState(''),[msg,say]=useState('');
  const [form,edit]=useState<{id:string;kind:Kind;orderId:string;version:number;max:number;method:string}|null>(null);
  const [busy,wait]=useState(false);
  const inRange=(s:string)=>{const d=day(s);return (!from||d>=from)&&(!to||d<=to)};
  const byDate=orders.filter(o=>inRange(o.createdAt)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const valid=byDate.filter(o=>!cancelled(o));
  const paid=paidByOrder(entries);
  const cash=entries.filter(e=>inRange(e.at));
  const totals=statement(cash);
  const rows=cash.filter(e=>!kind||e.kind===kind);
  const wanted=byDate.filter(o=>(!filter||(filter==='active'?!completed(o)&&!cancelled(o):filter==='pickup'?pickup(o):filter==='refund'?cancelled(o)&&!!paid.get(o.id):o.status===filter))&&
    [o.orderNumber,o.customerName,o.customerPhone,...o.items.map(i=>i.name)].join(' ').toLowerCase().replace(/\s/g,'').includes(query.toLowerCase().replace(/\s/g,'')));
  const value=sum(valid,o=>o.total);
  const top=new Map<string,number>();
  for(const o of valid.filter(completed))for(const i of o.items)top.set(i.name,(top.get(i.name)||0)+i.quantity);
  const best=[...top].sort((a,b)=>b[1]-a[1]).slice(0,5);
  function begin(k:Kind,o?:FlowerOrder){
    const amount=o?paid.get(o.id)||0:0;
    say('');edit({kind:k,id:crypto.randomUUID(),version:entries.length,orderId:o?.id||'',max:o?k==='refund'?amount:o.total-amount:1e12,method:o?.paymentMethod==='Click / Payme'?'Click / Payme':'Naqd'});
  }
  async function save(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!form||busy)return;
    const data=new FormData(e.currentTarget);
    const amount=Number(data.get('amount'));
    if(!window.confirm(labels[form.kind]+' · '+formatSom(amount)+' — qayd etilsinmi? Bu amal pul o‘tkazmaydi.'))return;
    wait(true);say('');
    try{
      const res=await fetch('/api/admin/entries',{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({...form,amount,method:data.get('method'),note:data.get('note')})});
      if(!res.ok){say(res.status===409?'Jurnal yangilandi. Oynani yoping va summani qayta tekshiring.':'Summa va izohni tekshiring. Qayd saqlanmadi.');return}
      onEntries((await res.json()).entries);edit(null);say('Jurnalga yozildi.');
    }catch{say('Aloqa uzildi. Shu oynadan qayta urinib ko‘ring.')}finally{wait(false)}
  }
  const target=orders.find(o=>o.id===form?.orderId);
  if(sync==='error'&&!orders.length&&!entries.length)return <p role="alert" className="py-6">Ma’lumotlar olinmadi. Qayta ulanmoqda…</p>;
  if(!sync)return <p role="status" className="py-6">Ma’lumotlar yuklanmoqda…</p>;
  return <div className="sf-report">
    <div className="sf-tools">
      {[['Bugun',1],['7 kun',7],['30 kun',30],['Barchasi',0]].map(([label,n])=>
        <button key={label} aria-pressed={n?from===dateAgo(Number(n)-1)&&to===dateAgo(0):!from&&!to} onClick={()=>{start(n?dateAgo(Number(n)-1):'');end(n?dateAgo(0):'');more(20)}}>{label}</button>)}
      <input aria-label="Boshlanish sanasi" type="date" value={from} max={to||dateAgo(0)} onChange={e=>start(e.target.value)}/>
      <input aria-label="Tugash sanasi" type="date" value={to} min={from} max={dateAgo(0)} onChange={e=>end(e.target.value)}/>
    </div>
    {from&&to&&from>to?<p role="alert">Sana oralig‘ini tekshiring.</p>:<>
    {mode!=='orders'&&<>
      <div className="sf-metrics">
        {([{name:'Buyurtma qiymati',v:value,Icon:ShoppingBag},{name:'Tasdiqlangan tushum',v:totals.receipt,Icon:ArrowDownLeft},{name:'Qaytarilgan pul',v:totals.refund,Icon:ArrowUpRight},{name:'Xarajat',v:totals.expense,Icon:ArrowUpRight},{name:'Sof pul oqimi',v:totals.net,Icon:Wallet}]).map(({name,v,Icon})=>
          <div key={name}><Icon size={17}/>{name}<strong>{money(v)}</strong>so‘m</div>)}
      </div>
      <p className="sf-help">Buyurtmalar yaratilgan sana bo‘yicha, pul esa jurnalga kiritilgan sana bo‘yicha hisoblanadi. Tushumni admin tasdiqlaydi. Sof pul oqimi = tushum − qaytarim − xarajat.</p>
    </>}
    {mode==='overview'&&<>
      <div className="sf-split">
        <section><h3>Buyurtmalar · {byDate.length}</h3>
          {statuses.map((s,i)=><div key={s} className="sf-line"><span>{i===2?'Yo‘lda':i===3?'Bajarildi':s}</span><b>{byDate.filter(o=>o.status===s).length}</b></div>)}
          <button className="sf-solid" onClick={openOrders}>Buyurtmalarni ochish →</button>
        </section>
        <section><h3>Savdo tafsilotlari</h3>
          {([['Gullar qiymati',sum(valid,o=>o.subtotal)],['Yetkazish haqi',sum(valid,o=>o.deliveryPrice)],['Ball va chegirmalar',sum(valid,o=>Math.max(0,gross(o)-o.subtotal))],['O‘rtacha buyurtma',valid.length?Math.round(value/valid.length):0],['Bekor qilingan summa',sum(byDate.filter(cancelled),o=>o.total)]] as const).map(([k,v])=><div key={k} className="sf-line"><span>{k}</span><b>{formatSom(v)}</b></div>)}
          <p className="sf-help">Olib ketish · {valid.filter(pickup).length} &nbsp; Kuryer · {valid.filter(o=>!pickup(o)).length}</p>
        </section>
        <section><h3>Eng ko‘p sotilgan gullar</h3>
          {!best.length&&<p className="sf-help">Bajarilgan buyurtmalar yo‘q.</p>}
          {best.map(([name,n])=><div key={name} className="sf-line"><span>{name}</span><b>{n} ta</b></div>)}
        </section>
        <section><h3>To‘lov usullari</h3>{methods.map(m=>{const t=statement(cash.filter(e=>e.method===m));return <div className="sf-line" key={m}><span>{m}</span><b>{formatSom(t.receipt-t.refund)}</b></div>})}
        <p className="sf-help">Tasdiqlangan tushumdan qaytarilgan pul ayrildi.</p></section>
      </div>
    </>}
    {mode==='cash'&&<>
      <div className="sf-tools"><select aria-label="Amal turi" value={kind} onChange={e=>choose(e.target.value)}><option value="">Barcha amallar</option>{Object.entries(labels).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
      <button onClick={openOrders}>Tushum yoki qaytarim</button>
      <button className="sf-solid" disabled={sync==='error'} onClick={()=>begin('expense')}>+ Xarajat</button>
      <button disabled={!rows.length} onClick={()=>exportJournal(rows,orders)}><Download size={15}/> CSV</button></div>
      {!rows.length&&<p className="sf-help">Bu davr uchun pul harakati qayd etilmagan.</p>}
      {rows.slice(0,limit).map(e=><div className="sf-line" key={e.id}><div><strong>{labels[e.kind]} · {e.method}</strong> {orders.find(o=>o.id===e.orderId)?.orderNumber}<small>{stamp(e.at)} · {e.note}</small></div><b style={{color:e.kind==='receipt'?'#14664b':'#a42b45'}}>{e.kind==='receipt'?'+':'−'}{formatSom(e.amount)}</b></div>)}
    </>}
    {mode==='orders'&&<>
      <div className="sf-tools"><label className="sf-find"><Search size={16}/><input aria-label="Qidirish" placeholder="Ism, telefon, raqam, gul" type="search" value={query} onChange={e=>search(e.target.value)}/></label>
        <select aria-label="Buyurtmalarni saralash" value={filter} onChange={e=>select(e.target.value)}><option value="">Barcha holatlar</option><option value="active">Faol buyurtmalar</option><option value="pickup">Olib ketish</option><option value="refund">Bekor qilingan, puli qaytmagan</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>
        <b>{wanted.length} ta</b>
      </div>
      {!wanted.length&&<p className="sf-help">Buyurtma topilmadi. Sana yoki filtrni o‘zgartiring.</p>}
      {wanted.slice(0,limit).map(o=>{
        const net=paid.get(o.id)||0;
        const idx=statuses.indexOf(o.status);
        const next=pickup(o)&&idx===1?3:idx+1;
        const history=entries.filter(e=>e.orderId===o.id);
        return <details key={o.id} className="sf-order">
          <summary>
            <div><strong>{o.orderNumber}</strong><small>{stamp(o.createdAt)}</small></div>
            <div>{o.customerName}<small>{pickup(o)?'Olib ketish':'Kuryer'} · {o.deliverySlot}</small></div>
            <span className={'sf-phase phase'+idx}>{idx===3?'Bajarildi':o.status}</span>
            <div className="text-right"><b>{formatSom(o.total)}</b><small>{cancelled(o)&&net?'Qaytarish kerak':!o.total?'Ball bilan':net===o.total?'To‘langan':net?'Qisman':history.length?'Qaytarilgan':'Tasdiqlanmagan'}</small></div>
            <ChevronDown size={16}/>
          </summary>
          <div className="sf-inner">
            <a href={'tel:'+o.customerPhone.replace(/[^+0-9]/g,'')} className="underline">{o.customerPhone}</a> · {o.deliveryMethodTitle}
            {!pickup(o)&&<p>{o.district}, {o.address}</p>}
            {o.isSurprise&&<p>Qabul qiluvchi · {o.recipientName} · {o.recipientPhone}</p>}
            {o.cardMessage&&<p>Tabriknoma · {o.cardMessage}</p>}
            {o.items.map((i,j)=><div className="sf-line" key={j}>{i.image&&<img loading="lazy" className="size-10 rounded-lg object-cover" src={i.image} alt=""/>}<div className="flex-1">{i.name} × {i.quantity}<small>{i.variantLabel}</small></div><b>{formatSom(i.quantity*i.unitPrice)}</b></div>)}
            <p className="sf-help">Yetkazish · {formatSom(o.deliveryPrice)} &nbsp; Ball va chegirma · {formatSom(Math.max(0,gross(o)-o.subtotal))}</p>
            <p>{o.paymentMethod} · Qayd etilgan to‘lov <b>{formatSom(net)}</b></p>
            {history.map(e=><small key={e.id}>{stamp(e.at)} · {labels[e.kind]} · {e.method} · {formatSom(e.amount)} {e.note}</small>)}
            <div className="sf-tools">
              {!cancelled(o)&&net<o.total&&<button disabled={sync==='error'} onClick={()=>begin('receipt',o)}>+ Tushum</button>}
              {net>0&&<button disabled={sync==='error'} onClick={()=>begin('refund',o)}>Qaytarimni qayd etish</button>}
              {idx>=0&&idx<3&&<>
                <button disabled={!!saving||sync==='error'} onClick={()=>change(o,statuses[4])}>Bekor qilish</button>
                <button className="sf-solid" disabled={!!saving||sync==='error'} onClick={()=>change(o,statuses[next])}>{saving===o.id?'Saqlanmoqda…':next===1?'Qabul qilish':next===2?'Kuryerga berish':'Topshirildi'}</button>
              </>}
            </div>
          </div>
        </details>
      })}
    </>}
    {((mode==='cash'&&rows.length>limit)||(mode==='orders'&&wanted.length>limit))&&<button onClick={()=>more(limit+20)}>Yana ko‘rsatish</button>}
    </>}
    {!form&&msg&&<p role="status" className="sf-help">{msg}</p>}
    {form&&<dialog className="sf-money" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{e.preventDefault();if(!busy){edit(null);say('')}}}>
      <form onSubmit={save}>
        <h3>{labels[form.kind]} {target?.orderNumber}</h3>
        <p className="sf-help">Faqat amalga oshgan pul harakatini yozing. Bu yerda pul o‘tkazilmaydi.</p>
        <label>Summa (so‘m)<input required type="number" inputMode="numeric" name="amount" min={1} max={form.max} defaultValue={target?form.max:undefined}/></label>
        <label>Usul<select name="method" defaultValue={form.method}>{methods.map(m=><option key={m}>{m}</option>)}</select></label>
        <label>{form.kind==='receipt'?'Izoh (ixtiyoriy)':'Sabab'}<input name="note" required={form.kind!=='receipt'} maxLength={140}/></label>
        {msg&&<p role="alert">{msg}</p>}
        <div className="sf-tools"><button type="button" disabled={busy} onClick={()=>{edit(null);say('')}}>Yopish</button><button className="sf-solid" disabled={busy||sync==='error'}>{busy?'Saqlanmoqda…':'Qayd etish'}</button></div>
      </form>
    </dialog>}
  </div>
}
