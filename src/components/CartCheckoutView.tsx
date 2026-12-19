import {tr} from '../locale';
import {FlowerPoints} from './FlowerPoints';
import {customerHeaders} from '../customerAuth';
import {Truck,Store,CheckCircle2, Flower2, Minus, Plus, Trash2} from 'lucide-react';
import {useEffect,useState, type FormEvent} from 'react';
import {
  formatSom,
  type DeliveryOption,
  type FlowerOrder,
  type OrderItemRecord,
} from '../data/catalog';

export interface CartItem extends OrderItemRecord {
  cartKey: string;
}

interface CartCheckoutViewProps {
  items: CartItem[];
  deliveryOptions: DeliveryOption[];
  districts: string[];
  deliverySlots: string[];
  initialCustomerName?: string;
  initialTelegramUsername?: string;
  initialTelegramChatId?: number;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: FlowerOrder) => void;
  onGoToCatalog: () => void;
}

const FREE_DELIVERY_THRESHOLD = 600000;

export function CartCheckoutView({
  items,
  deliveryOptions,
  districts,
  deliverySlots,
  initialCustomerName = '',
  initialTelegramUsername,
  initialTelegramChatId,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onGoToCatalog,
}: CartCheckoutViewProps) {
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState('+998 ');
  const [isSurprise, setIsSurprise] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+998 ');
  const [district, setDistrict] = useState(districts[0] || 'Mirzo Ulug‘bek tumani');
  const [address, setAddress] = useState('');
  const [deliveryMethodId, setDeliveryMethodId] = useState(
    deliveryOptions[0]?.id || 'standard-center'
  );
  const [deliverySlot, setDeliverySlot] = useState(deliverySlots[0] || '');
  const [cardMessage, setCardMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Naqd (Kuryerga)' | 'Click / Payme'
  >('Click / Payme');
  const [mapCoords, setMapCoords] = useState<{lat: number; lng: number}>({
    lat: 41.3111,
    lng: 69.2797,
  });
  const [locationPinned, setLocationPinned] = useState(false);
  const [locating, setLocating] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<FlowerOrder | null>(null);

  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const selectedDelivery =
    deliveryOptions.find((d) => d.id === deliveryMethodId) || deliveryOptions[0];
  const qualifiesFree =
    subtotal >= FREE_DELIVERY_THRESHOLD && selectedDelivery?.id === 'standard-center';
  const deliveryCost = items.length === 0 || qualifiesFree ? 0 : selectedDelivery?.price || 0;
  const pickup=deliveryMethodId==='pickup';
  const [funds,setFunds]=useState<number|null>(null);
  const [apply,setApply]=useState(false);
  useEffect(()=>{
    let active=true;
    async function refresh(){
      if(document.hidden)return;
      try {
        const headers=await customerHeaders();
        if(!headers.Authorization){if(active){setFunds(null);setApply(false)}return}
        const res=await fetch('/api/account',{headers,cache:'no-store'});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(active)setFunds(data.points);
      }catch{if(active){setFunds(null);setApply(false)}}
    }
    void refresh();
    window.addEventListener('refresh-points',refresh);
    window.addEventListener('focus',refresh);
    const timer=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('refresh-points',refresh);window.removeEventListener('focus',refresh)};
  },[]);
  const pointsToUse=apply?Math.min(funds??0,subtotal):0;
  const total=subtotal+deliveryCost-pointsToUse;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (!/^998\d{9}$/.test(phoneDigits)) {
      setErrorMsg(tr("Iltimos, to‘g‘ri O‘zbekiston telefon raqamini kiriting (+998 XX XXX XX XX)."));
      return;
    }

    if (!customerName.trim() || (!pickup&&!address.trim())) {
      setErrorMsg(tr("Iltimos, ismingiz va manzilni to‘liq kiriting."));
      return;
    }

    setSubmitting(true);
    try {
      const fullAddress = locationPinned
        ? `${address.trim()} (Karta: ${mapCoords.lat.toFixed(5)}, ${mapCoords.lng.toFixed(5)})`
        : address.trim();

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', ...await customerHeaders()},
        body: JSON.stringify({
          referral:(()=>{try{return localStorage.getItem('sfRef')}catch{return null}})(),
          pointsToUse,
          customerName,
          customerPhone,
          isSurprise:!pickup&&isSurprise,
          recipientName: !pickup&&isSurprise ? recipientName : undefined,
          recipientPhone: !pickup&&isSurprise ? recipientPhone : undefined,
          district:pickup?'SOFIA FLOWERS':district,
          address: pickup?'Do‘kondan olib ketish':fullAddress,
          deliveryMethodId,
          deliverySlot,
          cardMessage,
          paymentMethod,
          telegramUsername: initialTelegramUsername,
          telegramChatId: initialTelegramChatId,
          items: items.map(({cartKey: _omit, ...rest}) => rest),
        }),
      });
      const data = (await response.json()) as {order?: FlowerOrder; error?: string};
      if (!response.ok || !data.order) {
        if(response.status===409) window.dispatchEvent(new Event("refresh-points"));
        setErrorMsg(data.error || tr("Buyurtmani saqlashda xatolik yuz berdi."));
        return;
      }

      onOrderCreated(data.order);
      onClearCart();
      setConfirmedOrder(data.order);
    } catch {
      setErrorMsg(tr("Buyurtma saqlanmadi. Iltimos, qayta urinib ko‘ring."));
    } finally {
      setSubmitting(false);
    }
  };

  const receiptId=confirmedOrder?.id;
  useEffect(()=>{
    if(!receiptId)return;
    let live=true;
    async function refresh(){
      if(document.hidden)return;
      try{
        const res=await fetch('/api/order-progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:receiptId}),cache:'no-store'});
        if(!res.ok)return;
        const data=await res.json();
        if(live)setConfirmedOrder(prev=>prev&&prev.id===receiptId?{...prev,status:data.status}:prev);
      }catch{/* Keep the last known status while offline. */}
    }
    const timer=setInterval(refresh,15000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[receiptId]);

  if (confirmedOrder) {
    return (
      <section className="taste-enter mx-auto max-w-xl px-4 py-8 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center sm:p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#77354D]" aria-hidden="true" />
          <h1 className="font-display mt-3 text-3xl font-semibold text-[#241C19]">
            {tr('Buyurtma')} #{confirmedOrder.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-[#645A57]">{tr('Rahmat,')} {confirmedOrder.customerName}!</p>
          <p role="status" className="mt-3 rounded-xl bg-[#f8eaf0] p-3 font-semibold text-[#722743]">
            {confirmedOrder.deliveryMethodId==='pickup'&&confirmedOrder.status==='Yetkazib berildi'?tr('Topshirildi'):tr(confirmedOrder.status)}
          </p>

          <div className="mt-6 space-y-2 rounded-xl bg-[#F4EDE4]/90 p-4 text-left text-[13px]">
            <div className="flex justify-between gap-4">
              <span className="text-[#645A57]">{tr("Manzil")}</span>
              <span className="text-right font-medium text-[#241C19]">
                {confirmedOrder.deliveryMethodId==='pickup'?tr('SOFIA FLOWERS do‘koni'):tr(confirmedOrder.district)+', '+confirmedOrder.address}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#645A57]">{tr(confirmedOrder.deliveryMethodId==='pickup'?'Olib ketish vaqti':'Yetkazish vaqti')}</span>
              <span className="font-medium text-[#241C19]">
                {tr(confirmedOrder.deliverySlot)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#645A57]">{tr("To‘lov usuli")}</span>
              <span className="font-medium text-[#241C19]">
                {tr(confirmedOrder.paymentMethod)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EADFD3] pt-2 text-sm font-semibold text-[#241C19]">
              <span>{tr("Jami summa")}</span>
              <span className="tabular-nums">{formatSom(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onGoToCatalog();
              }}
              className="taste-btn min-h-[46px] flex-1 rounded-xl bg-[#77354D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#59253A]"
            >{tr(" Katalogga qaytish ")}</button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="taste-enter mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="taste-surface rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-10 w-10 text-[#77354D]" aria-hidden="true" />
          <h1 className="font-display mt-3 text-2xl font-semibold text-[#241C19]">{tr(" Savatingiz hozircha bo‘sh ")}</h1>
          <p className="mt-1.5 text-sm text-[#645A57]">{tr(" Katalogdan yoqqan buketingizni tanlang yoki o‘zingiz yig‘ing. ")}</p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="taste-btn mt-5 inline-flex min-h-[46px] items-center rounded-xl bg-[#77354D] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#59253A]"
          >{tr(" Katalogga o‘tish ")}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="taste-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="taste-surface max-w-md rounded-2xl px-5 py-4">
        <p className="text-[13px] font-medium text-[#77354D]">
          SOFIA FLOWERS · {items.length}{tr(" xil mahsulot ")}</p>
        <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">{tr("Savat")}</h1>
      </div>

      <section className="taste-surface mt-4 rounded-2xl p-4">
        <h2 className="font-semibold">{tr('Qanday olasiz?')}</h2>
        <div className="sf-choice">
          <button type="button" aria-pressed={!pickup} onClick={()=>{if(pickup)setDeliveryMethodId('standard-center')}}><Truck size={21}/>{tr('Yetkazib berish')}</button>
          <button type="button" aria-pressed={pickup} onClick={()=>setDeliveryMethodId('pickup')}><Store size={21}/>{tr('Do‘kondan olib ketish')}</button>
        </div>
        {pickup&&<p className="text-sm mt-3">SOFIA FLOWERS · 10:00 – 00:00 · {tr('Bepul')}<br/><a target="_blank" rel="noopener noreferrer" href="https://maps.app.goo.gl/ydCEmGbWzZY5w9Sy7" className="underline text-[#77354d]">{tr('Do‘konni xaritada ochish')} ↗</a></p>}
        <div className="sf-earn-box">
          <strong>{tr('Ball yig‘ing, bepul gul oling!')}</strong>
          <small>{tr('1 ball = 1 so‘m. Yetkazish haqi alohida.')}</small>
          {funds!==null?<><p className="my-2">{tr('Ballarim')} · <b>{funds.toLocaleString('ru-RU')}</b></p>
          {funds>0&&<label className="flex items-center gap-3 py-2 cursor-pointer"><input type="checkbox" className="size-5 accent-[#77354d]" checked={apply} onChange={e=>setApply(e.target.checked)}/>{tr('Ball ishlatish')} · −{formatSom(Math.min(funds,subtotal))}</label>}
          {subtotal>pointsToUse&&<div aria-live="polite">{tr('Buyurtma bajarilgach')} <FlowerPoints amount={subtotal-pointsToUse}/></div>}</>:<small>{tr('Hisobingizga kirib xarid qiling. Ballar chegirmadan keyingi gul narxidan hisoblanadi.')}</small>}
        </div>
      </section>











      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
            {deliveryMethodId==='standard-center'&&<>
          <div className="taste-surface rounded-xl p-4 text-[13px]">
            {remainingForFree > 0 ? (
              <p className="text-[#645A57]">{tr(" Bepul yetkazib berish uchun yana")}{' '}
                <span className="tabular-nums font-semibold text-[#77354D]">
                  {formatSom(remainingForFree)}
                </span>{' '}{tr(" qo‘shing. ")}</p>
            ) : (
              <p className="font-medium text-[#77354D]">{tr(" Tabriklaymiz! Standart Toshkent kuryeri siz uchun bepul. ")}</p>
            )}
          </div>
            </>}

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.cartKey}
                className="taste-surface flex items-center gap-3.5 rounded-2xl p-4"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F4EDE4]">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Flower2 className="h-5 w-5 text-[#77354D]" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#241C19]">
                    {item.name}
                  </p>
                  <p className="truncate text-[13px] text-[#645A57]">{item.variantLabel}</p>
                  <p className="tabular-nums mt-1 text-[13px] font-semibold text-[#241C19]">
                    {formatSom(item.unitPrice * item.quantity)}
                    {!pointsToUse&&<span className="block mt-1"><FlowerPoints amount={item.unitPrice*item.quantity}/></span>}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.cartKey)}
                    aria-label={`${item.name}ni o‘chirish`}
                    className="p-1.5 text-[#645A57] hover:text-[#77354D]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="flex items-center rounded-lg border border-[#EADFD3] bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, -1)}
                      aria-label={tr("Kamaytirish")}
                      className="taste-btn flex h-9 w-9 items-center justify-center text-[#241C19]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums w-6 text-center text-xs font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, 1)}
                      aria-label={tr("Ko‘paytirish")}
                      className="taste-btn flex h-9 w-9 items-center justify-center text-[#241C19]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="taste-surface space-y-2 rounded-2xl p-4 text-[13px] text-[#645A57]">
            <div className="flex justify-between">
              <span>{tr("Gullar narxi")}</span>
              <span className="tabular-nums text-[#241C19]">{formatSom(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>{tr(pickup?'Do‘kondan olib ketish':'Yetkazib berish')}</span>
              <span className="tabular-nums text-[#241C19]">
                {deliveryCost === 0 ? tr("Bepul") : formatSom(deliveryCost)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EADFD3] pt-2 text-sm font-semibold text-[#241C19]">
              <span>{tr("Jami to‘lov")}{pointsToUse>0 && <small className="block text-rose-800">{tr('Ball bilan')} −{formatSom(pointsToUse)}</small>}</span>
              <span className="tabular-nums">{formatSom(total)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
          <div className="taste-surface space-y-3.5 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-[#241C19]">{tr(" Buyurtmachi ma‘lumotlari ")}</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#645A57]">{tr("Ismingiz *")}</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={tr("Masalan: Azizbek")}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#645A57]">{tr(" Telefon raqamingiz * ")}</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                />
              </div>
            </div>

            {!pickup&&<>
            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] font-medium text-[#241C19]">
              <input
                type="checkbox"
                checked={isSurprise}
                onChange={(e) => setIsSurprise(e.target.checked)}
                className="h-4 w-4 rounded border-[#EADFD3] accent-[#77354D]"
              />
              <span>{tr("Boshqa kishiga sovg‘a (Syurpriz yetkazib berish)")}</span>
            </label>

            {isSurprise && (
              <div className="grid grid-cols-1 gap-3 border-t border-[#EADFD3] pt-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-[#645A57]">{tr(" Qabul qiluvchi ismi ")}</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={tr("Masalan: Madina")}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#645A57]">{tr(" Qabul qiluvchi telefoni ")}</label>
                  <input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+998 93 000 00 00"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                  />
                </div>
              </div>
            )}
            </>}
          </div>

          <div className="taste-surface space-y-3.5 rounded-2xl p-6">
            {!pickup&&<>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#241C19]">{tr(" Yetkazib berish manzili va vaqti (10:00 – 00:00) ")}</h2>
              <span className="rounded-full bg-[#77354D]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#77354D]">{tr(" Faqat Toshkent shahri ")}</span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#EADFD3] bg-white">
              <iframe
                title={tr("Toshkent xaritasi")}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapCoords.lng - 0.02}%2C${mapCoords.lat - 0.012}%2C${mapCoords.lng + 0.02}%2C${mapCoords.lat + 0.012}&layer=mapnik&marker=${mapCoords.lat}%2C${mapCoords.lng}`}
                className="h-44 w-full border-0"
                loading="lazy"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD3] bg-[#FBF8F3] px-3 py-2">
                <span className="text-[11px] text-[#645A57]">
                  {locationPinned
                    ? `${tr("Belgilangan joy")}: ${mapCoords.lat.toFixed(4)}, ${mapCoords.lng.toFixed(4)}`
                    : tr("Xaritada o‘z joyingizni belgilang")}
                </span>
                <button
                  type="button"
                  disabled={locating}
                  onClick={() => {
                    if (!navigator.geolocation) return;
                    setLocating(true);
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setMapCoords({
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                        });
                        setLocationPinned(true);
                        setLocating(false);
                      },
                      () => setLocating(false),
                      {enableHighAccuracy: true, timeout: 8000}
                    );
                  }}
                  className="taste-btn rounded-lg bg-[#77354D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#59253A] disabled:opacity-60"
                >
                  {locating ? tr("Aniqlanmoqda...") : tr("Mening joylashuvimni belgilash")}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {deliveryOptions.filter(o=>o.id!=='pickup').map((opt) => {
                const active = opt.id === deliveryMethodId;
                const effectivePrice =
                  subtotal >= FREE_DELIVERY_THRESHOLD && opt.id === 'standard-center'
                    ? 0
                    : opt.price;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMethodId(opt.id)}
                    className={`taste-btn flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[13px] ${
                      active
                        ? 'border-[#77354D] bg-[#F6E9EC]/75'
                        : 'border-[#EADFD3] bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-[#241C19]">{tr(opt.title)}</p>
                      <p className="text-[#645A57]">{tr(opt.eta)}</p>
                    </div>
                    <span className="tabular-nums font-semibold text-[#241C19]">
                      {effectivePrice === 0 ? tr("Bepul") : formatSom(effectivePrice)}
                    </span>
                  </button>
                );
              })}
            </div>
            </>}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!pickup&&<>
              <div>
                <label className="block text-[13px] font-medium text-[#645A57]">{tr("Tuman")}</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {tr(d)}
                    </option>
                  ))}
                </select>
              </div>
            </>}
              <div>
                <label className="block text-[13px] font-medium text-[#645A57]">{tr(pickup?'Olib ketish vaqti':'Yetkazish vaqti')}</label>
                <select
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
                >
                  {deliverySlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {tr(slot)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!pickup&&<>
            <div>
              <label className="block text-[13px] font-medium text-[#645A57]">{tr(" Ko‘cha, uy va xonadon * ")}</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={tr("Ko‘cha nomi, uy raqami, mo‘ljal")}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
              />
            </div>
            </>}

            <div>
              <label className="block text-[13px] font-medium text-[#645A57]">{tr(" Bepul tabriknoma matni (ixtiyoriy) ")}</label>
              <textarea
                rows={2}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder={tr("Yurakdan chiqqan iliq tilaklaringiz...")}
                className="mt-1 w-full rounded-xl border border-[#EADFD3] bg-white p-3 text-sm text-[#241C19] focus:border-[#77354D] focus:outline-none"
              />
            </div>

            {total>0&&<>
            <div>
              <p className="text-[13px] font-medium text-[#645A57]">{tr("To‘lov turi")}</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['Click / Payme', 'Naqd (Kuryerga)'] as const).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`taste-btn min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-medium ${
                        paymentMethod === method
                          ? 'border-[#77354D] bg-[#77354D] text-white'
                          : 'border-[#EADFD3] bg-white text-[#241C19]'
                      }`}
                    >
                      {tr(pickup&&method==='Naqd (Kuryerga)'?'Naqd (do‘konda)':method)}
                    </button>
                  )
                )}
              </div>
            </div>
            </>}

            {errorMsg && (
              <p className="rounded-xl border border-[#77354D]/40 bg-[#F6E9EC] px-3.5 py-2.5 text-[13px] font-medium text-[#77354D]">
                {tr(errorMsg)}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="taste-btn flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#77354D] px-5 py-3 text-sm font-medium text-white hover:bg-[#59253A] disabled:opacity-60"
            >
              {submitting
                ? tr("Buyurtma rasmiylashtirilmoqda...")
                : `${tr("Buyurtmani tasdiqlash")} · ${formatSom(total)}`}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

