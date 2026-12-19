import type {Entry} from './finance';
import {Promo} from './components/Promo';
import type {TelegramWebAppUser} from './types/telegram';
import {useEffect, useMemo, useRef, useState} from 'react';
import {Account} from './components/Account';
import {AdminPanel} from './components/AdminPanel';
import {BottomTabBar} from './components/BottomTabBar';
import {CartCheckoutView, type CartItem} from './components/CartCheckoutView';
import {CatalogSection} from './components/CatalogSection';
import {MiniAppHeader, type MiniAppTab} from './components/MiniAppHeader';
import {
  BOUQUET_CATALOG, storefrontProduct,
  DELIVERY_OPTIONS,
  DELIVERY_SLOTS,
  TASHKENT_DISTRICTS,
  formatSom,
  type BouquetProduct,
  type BouquetSizeOption,
  type FlowerOrder,
  type OrderStatus,
} from './data/catalog';

export default function App() {
  const [activeTab, setActiveTab] = useState<MiniAppTab>('catalog');
  const [lang,setLang]=useState('uz');
  function selectLanguage(value:string){
    document.documentElement.lang=value;
    setLang(value);
    try{localStorage.setItem('sfLang',value)}catch{}
  }
  useEffect(()=>{
    try{
      if(localStorage.getItem('sfLang')==='ru') selectLanguage('ru');
      const code=new URLSearchParams(location.search).get('ref');
      if(code && /^[a-f0-9]{32}$/.test(code)) localStorage.setItem('sfRef',code);
    }catch{}
    const open=()=>{setActiveTab('free');window.scrollTo(0,0)};
    window.addEventListener('show-promo',open);
    return ()=>window.removeEventListener('show-promo',open);
  },[]);
  const [added,notifyAdded]=useState(0);
  useEffect(()=>{
    if(!added)return;
    const timer=setTimeout(()=>notifyAdded(0),2600);
    return ()=>clearTimeout(timer);
  },[added]);
  const [auth, setAuth] = useState('');
  const [entries,setEntries]=useState<Entry[]>([]);
  const [sync,setSync]=useState('');
  const revision = useRef(0);
  const [products, setProducts] = useState<BouquetProduct[]>(BOUQUET_CATALOG);
  const [orders, setOrders] = useState<FlowerOrder[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [tgUser, setTgUser] = useState<TelegramWebAppUser>();
  useEffect(() => {
    setTgUser(window.Telegram?.WebApp?.initDataUnsafe?.user);
    if (new URLSearchParams(window.location.search).has('kabinet')) setActiveTab('account');
  }, []);

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (webApp) {
      webApp.ready();
      webApp.expand();
      webApp.setHeaderColor?.('#FBF8F3');
      webApp.setBackgroundColor?.('#FBF8F3');
    }

    let mounted = true;
    let refreshing = false;
    async function refresh() {
      if (refreshing || document.hidden) return;
      refreshing = true;
      const requestRevision = revision.current;
      try {
        const response = await fetch('/api/products', {cache: 'no-store'});
        if (response.ok) {
          const data = await response.json();
          if (mounted && requestRevision === revision.current && Array.isArray(data.catalog)) setProducts(data.catalog);
        }
        if (auth) {
          const res = await fetch('/api/orders', {headers: {Authorization: auth}, cache: 'no-store'});
          if(!res.ok||!response.ok)throw Error();
          const snapshot=await res.json();
          if(mounted&&revision.current===requestRevision){
            setOrders(snapshot.orders);setEntries(snapshot.entries);
            setSync(new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Tashkent'}));
          }
        }
      } catch {if(auth&&mounted)setSync('error')}
      finally { refreshing = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      mounted = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [auth]);

  const catalog = useMemo(() => products.map(storefrontProduct), [products]);
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  // Sync native Telegram MainButton when running inside Telegram client
  useEffect(() => {
    const mainBtn = window.Telegram?.WebApp?.MainButton;
    if (!mainBtn) return;

    if (activeTab !== 'cart' && cartCount > 0) {
      mainBtn.color = '#DF1B62';
      mainBtn.textColor = '#FFFFFF';
      mainBtn.text = `${lang==="ru"?"Корзина":"Savat"} (${cartCount}) · ${formatSom(cartSubtotal)}`;
      const openCart = () => setActiveTab('cart');
      mainBtn.onClick(openCart);
      mainBtn.show();
      return () => {
        mainBtn.offClick(openCart);
        mainBtn.hide();
      };
    }

    mainBtn.hide();
    return undefined;
  }, [activeTab, cartCount, cartSubtotal,lang]);

  const handleSelectTab = (tab: MiniAppTab) => {
    if (tab !== 'admin') { setAuth(''); setOrders([]);setEntries([]);setSync(''); }
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior:tab===activeTab?'auto':'instant'});
  };

  const handleAddToCart = (
    product: BouquetProduct,
    size: BouquetSizeOption,
    quantity: number
  ) => {
    notifyAdded(n=>n+1);
    const cartKey = `${product.id}::${size.id}`;
    setCart((prev) => {
      const existing = prev.find((it) => it.cartKey === cartKey);
      if (existing) {
        return prev.map((it) =>
          it.cartKey === cartKey ? {...it, quantity: it.quantity + quantity} : it
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId: product.id,
          name: product.name,
          variantLabel: `${size.label} (${size.stemCount})`,
          quantity,
          unitPrice: size.price,
          image: product.image,
        },
      ];
    });
  };

  const handleAddCustomBouquet = (payload: {
    name: string;
    variantLabel: string;
    unitPrice: number;
    image: string;
  }) => {
    const cartKey = `custom::${Date.now()}`;
    setCart((prev) => [
      ...prev,
      {
        cartKey,
        productId: 'custom-bouquet',
        name: payload.name,
        variantLabel: payload.variantLabel,
        quantity: 1,
        unitPrice: payload.unitPrice,
        image: payload.image,
      },
    ]);
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? {...item, quantity: item.quantity + delta}
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleAdvanceOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({status: nextStatus,confirmCancel:nextStatus==='Bekor qilindi'}),
      });
      if (res.ok) {
        const data = (await res.json()) as {order?: FlowerOrder};
        if (data.order) {
          revision.current++;
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? data.order! : o))
          );
          return;
        }
      }
      window.alert('Buyurtma holati saqlanmadi.');
    } catch { window.alert('Serverga ulanishda xato.'); }
  };

  return (
    <div className="sf-shop relative min-h-screen">

      <div className="relative z-10">
        <MiniAppHeader lang={lang} selectLanguage={selectLanguage}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          cartCount={cartCount}
        />

        <div role="status" aria-live="polite">
          {!!added && ['catalog','sale','premium'].includes(activeTab) &&
            <button key={added} className="sf-receipt" onClick={()=>{notifyAdded(0);handleSelectTab('cart')}}>
              <span aria-hidden="true">✓</span>
              {lang==='ru'?'Добавлено в корзину':'Savatga qo‘shildi'}
              <b>{lang==='ru'?'Перейти':'Ochish'} →</b>
            </button>}
        </div>
        <main className={activeTab === 'admin' ? 'pb-10' : 'pb-24'}>
          {(activeTab === 'catalog'||activeTab==='sale'||activeTab==='premium') && (
            <CatalogSection
              selectedCategory={activeTab==='sale'?'Aksiya':activeTab==='premium'?'Premium':'Bugungi vitrina'}
              products={catalog}
              telegramUserFirstName={tgUser?.first_name}
              onAddToCart={handleAddToCart}
            />
          )}

          {activeTab==='free' && <Promo shop={()=>handleSelectTab('catalog')} login={()=>handleSelectTab('account')}/>}
          {activeTab === 'account' && <Account products={catalog} onBonus={()=>handleSelectTab('free')} onBuy={(product,size)=>{handleAddToCart(product,size,1);handleSelectTab('cart')}} onShop={() => handleSelectTab('catalog')}/>}
          {activeTab === 'admin' && (
            <AdminPanel entries={entries} sync={sync} onEntries={next=>{revision.current++;setEntries(next)}} auth={auth} onUnlock={setAuth}
              products={products}
              orders={orders}
              onProductCreated={(product) => { revision.current++; setProducts(prev => [...prev.filter(p => p.id !== product.id), product]); }}
              onProductUpdated={(updated) => { revision.current++;
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
              }}
              onProductDeleted={(productId) => { revision.current++;
                setProducts((prev) => prev.filter((p) => p.id !== productId));
              }}
              onAdvanceOrderStatus={handleAdvanceOrderStatus}
              onBackToShop={() => handleSelectTab('catalog')}
            />
          )}

          {activeTab === 'cart' && (
            <CartCheckoutView
              items={cart}
              deliveryOptions={DELIVERY_OPTIONS}
              districts={TASHKENT_DISTRICTS}
              deliverySlots={DELIVERY_SLOTS}
              initialCustomerName={
                tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : ''
              }
              initialTelegramUsername={tgUser?.username ? `@${tgUser.username}` : undefined}
              initialTelegramChatId={tgUser?.id}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onClearCart={() => setCart([])}
              onOrderCreated={(newOrder) => setOrders((prev) => [newOrder, ...prev])}
              onGoToCatalog={() => handleSelectTab('catalog')}
            />
          )}
        </main>

        {activeTab !== 'admin' && (
          <BottomTabBar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            cartCount={cartCount}
          />
        )}
      </div>
    </div>
  );
}
