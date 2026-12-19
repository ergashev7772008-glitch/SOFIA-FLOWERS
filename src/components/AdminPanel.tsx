import {Commerce} from './Commerce';
import type {Entry} from '../finance';
import {LayoutDashboard,ClipboardList,Wallet,Images,Package,Settings} from 'lucide-react';
import {tr} from '../locale';
import {Stories} from './Stories';
import {ImageFile} from './ImageFile';
import {ProductEditor} from './ProductEditor';
import {
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  CATEGORIES,
  formatSom,
  type BouquetProduct,
  type FlowerOrder,
  type OrderStatus,
} from '../data/catalog';

interface AdminPanelProps {
  entries:Entry[];
  sync:string;
  onEntries:(v:Entry[])=>void;
  products: BouquetProduct[];
  auth: string;
  onUnlock: (auth: string) => void;
  orders: FlowerOrder[];
  onProductCreated: (product: BouquetProduct) => void;
  onProductUpdated: (product: BouquetProduct) => void;
  onProductDeleted: (productId: string) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  onBackToShop: () => void;
}

type AdminSection = 'overview'|'cash'|'stories'|'orders' | 'add-product' | 'discounts' | 'notifications';

const PRESET_IMAGES = [
  '/assets/aistudio/IMAGE_2026-12-06_15_10_19_86db761b.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_13_e73f3ca2.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_15_fb759334.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_19_42c122f6.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_09_31_c26ce092.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_09_43_c26ce092.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_34_33_5efacddb.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_35_13_2b82b1f1.jpg',
];

const tabs=[
  ['overview','Umumiy',LayoutDashboard],['orders','Buyurtmalar',ClipboardList],['cash','Pul oqimi',Wallet],
  ['discounts','Katalog',Package],['add-product','Gul qo‘shish',Plus],['stories','Storis',Images],['notifications','Sozlamalar',Settings],
] as const;
export function AdminPanel({
  products, auth, onUnlock, entries, sync, onEntries,
  orders,
  onProductCreated,
  onProductUpdated,
  onProductDeleted,
  onAdvanceOrderStatus,
  onBackToShop,
}: AdminPanelProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [catalogQuery,setCatalogQuery]=useState('');
  const [section, setSection] = useState<AdminSection>('overview');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add product form state
  const [name, setName] = useState('');
  const [savingOrder,setSavingOrder]=useState('');
  async function changeOrder(order:FlowerOrder,status:OrderStatus){
    if(savingOrder)return;
    if(status==='Bekor qilindi'&&!window.confirm('#'+order.orderNumber+' buyurtmani bekor qilmoqchisiz.\nBuni aniq xohlaysizmi?'))return;
    setSavingOrder(order.id);
    try{await onAdvanceOrderStatus(order.id,status);}finally{setSavingOrder('');}
  }
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stemCount, setStemCount] = useState('');
  const [image, setImage] = useState(PRESET_IMAGES[0]);
  const [discountPercent, setDiscountPercent] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  // Discount editing state
  const [discountDrafts, setDiscountDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Notification recipient state
  const [subscriptions,setSubscriptions]=useState<{instagram:boolean;telegram:boolean}>();
  const [botReady, setBotReady] = useState<boolean>();
  const [notifyRecipient, setNotifyRecipient] = useState('');
  useEffect(() => {
    if (auth) fetch('/api/admin/recipient', {headers: {Authorization: auth}})
      .then(res => res.ok ? res.json() : null).then(data => {if (data) {setNotifyRecipient(data.recipient); setBotReady(data.botConfigured);setSubscriptions(data.subscriptions); }}).catch(() => {});
  }, [auth]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || Number(price) <= 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({
          name: name.trim(),
          category,
          subtitle: subtitle.trim(),
          description: description.trim(),
          price: Number(price),
          stemCount: stemCount.trim(),
          image: image.trim(),
          discountPercent: Number(discountPercent || 0),
        }),
      });
      const data = (await res.json()) as {product?: BouquetProduct; error?: string};
      if (res.ok && data.product) {
        onProductCreated(data.product);
        setName('');
        setSubtitle('');
        setDescription('');
        setPrice('');
        setDiscountPercent('0');
        showToast(`"${data.product.name}" katalogga qo‘shildi!`);
        setSection('discounts');
      } else {
        showToast(data.error || 'Xatolik yuz berdi');
      }
    } catch { showToast('Mahsulot saqlanmadi.'); } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDiscount = async (productId: string, pct: number) => {
    const clamped = Math.max(0, Math.min(90, Math.round(pct)));
    setBusyId(productId);
    try {
      const res = await fetch(`/api/products/${productId}/discount`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({discountPercent: clamped}),
      });
      if (res.ok) {
        const data = (await res.json()) as {product?: BouquetProduct};
        if (data.product) {
          onProductUpdated(data.product);
          showToast(
            clamped > 0
              ? `${data.product.name} uchun ${clamped}% skidka qo‘yildi`
              : `${data.product.name} skidkasi olib tashlandi`
          );
          return;
        }
      }
      showToast('Chegirma saqlanmadi.');
    } catch {
      showToast('Server bilan aloqa yo‘q.');
    } finally { setBusyId(null); }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    setBusyId(productId);
    try {
      const res = await fetch(`/api/products/${productId}`, {method: 'DELETE', headers: {Authorization: auth}});
      if (res.ok) {
        onProductDeleted(productId);
        showToast(`"${productName}" o‘chirildi`);
      } else { showToast('Mahsulot o‘chirilmadi.'); }
    } catch { showToast('Serverga ulanib bo‘lmadi.'); } finally {
      setBusyId(null);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const header = 'Bearer ' + encodeURIComponent(passcodeInput);
    try {
      const response = await fetch('/api/admin/login', {method: 'POST', headers: {Authorization: header}});
      if (!response.ok) { setAuthError('Kodni tekshirib, qayta urinib ko‘ring.'); return; }
      onUnlock(header);
      setPasscodeInput('');
    } catch { setAuthError('Serverga ulanishda xato.'); }
  };

  if (!auth) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DF1B62]/10 text-[#DF1B62]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold text-[#241C19]">
            Admin Panelga kirish
          </h1>
          <p className="mt-1 text-xs text-[#6E5E56]">
            Davom etish uchun maxsus kodni kiriting
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Kodni kiriting..."
              autoFocus
              className="w-full rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-center text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
            />
            {authError && (
              <p className="text-xs font-medium text-red-600">{authError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onBackToShop}
                className="taste-btn flex-1 rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#241C19] hover:bg-[#F4EDE4]"
              >
                Orqaga
              </button>
              <button
                type="submit"
                className="taste-btn flex-1 rounded-xl bg-[#DF1B62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Kirish
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="sf-admin">
      <div className="sf-admin-card">
        <div className="sf-head">
          <div><h1>Do‘kon boshqaruvi</h1><small role="status">{sync==='error'?'Aloqa uzildi · qayta ulanmoqda':sync?'Yangilandi · '+sync+' · Toshkent':'Yuklanmoqda…'}</small></div>
          <button onClick={onBackToShop}>Do‘konga qaytish</button>
        </div>
        <nav aria-label="Boshqaruv bo‘limlari">{tabs.map(([id,label,Icon])=>
          <button key={id} aria-current={id===section?'page':undefined} onClick={()=>{setSection(id);setStatusMessage(null)}}>
            <Icon size={17}/>{label}{id==='orders'&&orders.some(o=>o.status==='Qabul qilindi')&&<b>{orders.filter(o=>o.status==='Qabul qilindi').length}</b>}
          </button>)}</nav>
        {statusMessage&&<p role="status" className="sf-help">{statusMessage}</p>}
        {section==='stories'&&<Stories auth={auth}/>}
        {section==='notifications'&&<>
      {subscriptions&&(!subscriptions.instagram||!subscriptions.telegram)&&
        <div role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>{[!subscriptions.instagram&&'Instagram',!subscriptions.telegram&&'Telegram'].filter(Boolean).join(' · ')}</strong>
          <p>{tr('Avtomatik tekshiruv hali ulanmagan.')}</p>
        </div>}
        </>}
        {section==='discounts'&&<ProductEditor products={products} auth={auth} onSaved={onProductUpdated}/>}
        {(section==='orders'||section==='overview'||section==='cash')&&
          <Commerce mode={section} orders={orders} entries={entries} auth={auth} sync={sync} onEntries={onEntries}
            change={changeOrder} saving={savingOrder} openOrders={()=>setSection('orders')}/>}
        {/* 2. ADD PRODUCT SECTION */}
        {section === 'add-product' && (
          <form onSubmit={handleCreateProduct} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Mahsulot nomi *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Pushti Pion Buketi"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Kategoriya
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Narxi (so‘m) *
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450000"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Skidka (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Qisqa sarlavha
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Yangi mualliflik guldastasi"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Gullar soni
                </label>
                <input
                  type="text"
                  value={stemCount}
                  onChange={(e) => setStemCount(e.target.value)}
                  placeholder="15 dona"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                Tavsif
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Guldasta tarkibi va o‘rami haqida..."
                className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6E5E56]">
                Rasm tanlang yoki URL kiriting
              </label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="mb-2 w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2 text-xs text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
              <ImageFile onChange={setImage}/>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {PRESET_IMAGES.map((imgUrl) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setImage(imgUrl)}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${
                      image === imgUrl ? 'border-[#DF1B62]' : 'border-transparent'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="taste-btn w-full rounded-xl bg-[#DF1B62] px-5 py-3 text-sm font-semibold text-white hover:bg-[#C01453] disabled:opacity-60"
            >
              {submitting ? 'Saqlanmoqda...' : 'Mahsulotni qo‘shish'}
            </button>
          </form>
        )}

        {/* 3. DISCOUNTS SECTION */}
        {section === 'discounts' && (
          <div className="mt-6 space-y-3">
            <input type="search" aria-label="Katalogdan qidirish" placeholder="Gul nomi yoki toifasi" className="w-full rounded-xl border p-3" value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)}/>
            {products.filter(product=>(product.name+' '+tr(product.category)).toLowerCase().includes(catalogQuery.toLowerCase().trim())).map((product) => {
              const currentPct = product.discountPercent || 0;
              const draft = discountDrafts[product.id] ?? String(currentPct);
              const basePrice = product.sizes[0]?.price || 0;
              const discountedPrice =
                currentPct > 0 ? Math.round(basePrice * (1 - currentPct / 100)) : basePrice;

              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EADFD3] bg-white p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-sm text-[#241C19]">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#DF1B62] tabular-nums">
                          {formatSom(discountedPrice)}
                        </span>
                        {currentPct > 0 && (
                          <span className="text-[#6E5E56] line-through tabular-nums">
                            {formatSom(basePrice)}
                          </span>
                        )}
                        {currentPct > 0 && (
                          <span className="rounded-full bg-[#DF1B62]/10 px-2 py-0.5 font-semibold text-[#DF1B62]">
                            -{currentPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={draft}
                      onChange={(e) =>
                        setDiscountDrafts((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="w-16 rounded-lg border border-[#EADFD3] px-2 py-1.5 text-center text-sm font-medium text-[#241C19]"
                    />
                    <span className="text-xs text-[#6E5E56]">%</span>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleSaveDiscount(product.id, Number(draft || 0))}
                      className="taste-btn rounded-xl bg-[#241C19] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3A2E2A]"
                    >
                      Saqlash
                    </button>
                    {currentPct > 0 && (
                      <button
                        type="button"
                        disabled={busyId === product.id}
                        onClick={() => handleSaveDiscount(product.id, 0)}
                        title="Skidkani olib tashlash"
                        className="rounded-xl border border-[#EADFD3] p-1.5 text-[#6E5E56] hover:text-[#DF1B62]"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleDeleteProduct(product.id, product.name)}
                      title="Mahsulotni o‘chirish"
                      className="rounded-xl border border-[#EADFD3] p-1.5 text-[#6E5E56] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. NOTIFICATIONS SECTION */}
        {section === 'notifications' && (
          <div className="mt-6 rounded-2xl border border-[#EADFD3] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#241C19]">
              Yangi zakaz bildirishnomasi (Uvedomleniye)
            </h2>
            <p className="mt-1 text-xs text-[#6E5E56]">
              Yangi buyurtma tushganda xabar yuboriladigan mas’ul shaxsning Telegram
              raqamli Chat ID sini kiriting. Qabul qiluvchi avval botda /start ni bosishi kerak.
            </p>
            {botReady === false && <p role="status">Xabar yuborish uchun hostingda TELEGRAM_BOT_TOKEN ni sozlang.</p>}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={notifyRecipient}
                onChange={(e) => setNotifyRecipient(e.target.value)}
                placeholder="@username yoki Telegram Chat ID"
                className="flex-1 rounded-xl border border-[#EADFD3] bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch('/api/admin/recipient', {method: 'PUT',
                      headers: {Authorization: auth, 'Content-Type': 'application/json'},
                      body: JSON.stringify({recipient: notifyRecipient.trim()})});
                    const data = await res.json();
                    showToast(res.ok ? 'Qabul qiluvchi saqlandi.' : data.error);
                  } catch { showToast('Saqlanmadi. Qayta urinib ko‘ring.'); }
                }}
                className="taste-btn rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Saqlash
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
