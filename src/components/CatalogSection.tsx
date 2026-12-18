import {FlowerPoints,pointsLabel} from './FlowerPoints';
import {tr} from '../locale';
import {Stories} from './Stories';
import {matchesSearch} from '../data/search';
import {TriangleAlert, Check, Flower2, Minus, Plus, Search, X} from 'lucide-react';
import {useDeferredValue,useEffect, useMemo, useRef, useState} from 'react';
import {
  displayCategory,
  formatSom,
  type BouquetCategory,
  type BouquetProduct,
  type BouquetSizeOption,
} from '../data/catalog';

interface CatalogSectionProps {
  selectedCategory: BouquetCategory;
  products: BouquetProduct[];
  telegramUserFirstName?: string;
  onAddToCart: (product: BouquetProduct, size: BouquetSizeOption, quantity: number) => void;
}

export function CatalogSection({
  selectedCategory, products,
  telegramUserFirstName,
  onAddToCart,
}: CatalogSectionProps) {
  const [range, setRange] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [failedImage, setFailedImage] = useState('');

  const [activeId, setActiveId] = useState<string | null>(null);
  const activeProduct = products.find(p => p.id === activeId);
  const [modalSizeId, setModalSizeId] = useState<string>('');
  const [modalQty, setModalQty] = useState<number>(1);
  const [modalImage, setModalImage] = useState<string>('');

  const query=useDeferredValue(searchQuery);
  const language=tr("Gullar");
  const filteredProducts = useMemo(() => {
    return products.flatMap(product=>{
      if(displayCategory(product)!==selectedCategory || (!matchesSearch(product,query) && !matchesSearch({...product,description:tr(product.description)},query)))return [];
      const sizes=product.sizes.filter(({price})=>range===0 ||
        (range===1 && price>=300000 && price<500000) ||
        (range===2 && price>=500000 && price<=1000000) ||
        (range===3 && price>1000000));
      if(!sizes.length)return [];
      const size=sizes.reduce((a,b)=>a.price<=b.price?a:b);
      return [{product,size}];
    });
  }, [products, selectedCategory, query, range,language]);

  const openModal = (product: BouquetProduct,currentSize:BouquetSizeOption) => {
    setFailedImage('');
    setActiveId(product.id);
    setModalSizeId(currentSize.id);
    setModalQty(1);
    setModalImage(product.image);
  };

  const activeModalSize = activeProduct
    ? activeProduct.sizes.find((s) => s.id === modalSizeId) || activeProduct.sizes[0]
    : null;

  const isOpen = Boolean(activeProduct && activeModalSize);
  useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;
    const root = document.documentElement;
    const oldOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      root.style.overflow = oldOverflow;
    };
  }, [isOpen]);

  return (
    <section className="sf-catalog mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <Stories />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="sf-heading">
          <p className="text-[13px] font-medium text-[#77354D]">
            {telegramUserFirstName
              ? `${tr('Salom')}, ${telegramUserFirstName} · ${tr('Ish vaqti')}: 10:00 – 00:00`
              : tr("Ish vaqti: 10:00 – 00:00 · 600 000 so‘mdan bepul yetkazish")}
          </p>
          <h1 className="font-display text-balance mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
            {tr(selectedCategory)}
          </h1>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 z-10 top-1/2 h-4 w-4 -translate-y-1/2 text-[#645A57]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr("Gul yoki rang bo‘yicha qidirish...")}
            aria-label={tr("Gullar katalogidan qidirish")}
            className="taste-surface min-h-[44px] w-full rounded-xl pl-10 pr-4 text-sm text-[#241C19] placeholder:text-[#645A57]/80 focus:border-[#77354D] focus:outline-none focus:ring-2 focus:ring-[#77354D]/20"
          />
        </div>
      </div>

      <div role="group" aria-label={tr("Narx bo‘yicha saralash, so‘m")} className="sf-filters">
        {[tr("Barchasi"),'300 000 – 500 000','500 000 – 1 000 000',tr("1 000 000 dan yuqori")].map((label,i)=>
          <button key={label} type="button" className="taste-btn" aria-pressed={range===i}
            onClick={e=>{setRange(i===range?0:i);e.currentTarget.scrollIntoView({inline:"nearest",block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}}>{label}</button>)}
      </div>

      {products.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-9 w-9 text-[#77354D]" aria-hidden="true" />
          <h2 className="font-display mt-3 text-2xl font-semibold text-[#241C19]">{tr(" Yangi mahsulotlar tez orada qo‘shiladi ")}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#645A57]">{tr(" Tayyor buketlar katalogi yangilanmoqda. Siz yuboradigan gullar rasmlari va narxlari shu yerda ko‘rinadi. ")}</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-8 w-8 text-[#77354D]" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[#241C19]">{tr(" So‘rovingiz bo‘yicha buket topilmadi ")}</p>
          <p className="mt-1 text-sm text-[#645A57]">{tr(" Boshqa narxni tanlang yoki qidiruvni tozalang. ")}</p>
          <button
            type="button"
            onClick={() => {
              setRange(0);
              setSearchQuery('');
            }}
            className="taste-btn mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#77354D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#59253A]"
          >{tr(" Filtrlarni tozalash ")}</button>
        </div>
      ) : (
        <div key={selectedCategory+range} className="sf-grid mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {filteredProducts.map(({product,size},i) => <button key={product.id} type="button" onClick={() => openModal(product,size)}
            aria-label={product.name + ', '+formatSom(size.price)+', '+pointsLabel(size.price)+tr(" — batafsil")} className="taste-card sf-product overflow-hidden rounded-2xl bg-[#F4EDE4] focus-visible:ring-2 focus-visible:ring-[#77354D]">
            <span className="block overflow-hidden"><img src={product.image} alt={product.name} loading={i<3?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} decoding="async" className="taste-photo aspect-[4/5] w-full object-cover" /></span>
            <strong className="sf-price">{formatSom(size.price)}</strong>
            <FlowerPoints amount={size.price}/>
          </button>)}
        </div>
      )}

      {activeProduct && activeModalSize && (
        <dialog
          ref={dialog}
          className="sf-bouquet"
          aria-labelledby="pdp-title"
          onCancel={() => setActiveId(null)}
          onClick={event => { if (event.target === event.currentTarget) setActiveId(null); }}
        >
          <button type="button" className="sf-close" onClick={() => setActiveId(null)} aria-label={tr("Oynani yopish")}>
            <X className="h-5 w-5" />
          </button>
          <div className="sf-bouquet-scroll">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="flex flex-col bg-[#F4EDE4] md:col-span-6">
                {failedImage !== (modalImage || activeProduct.image) ? (
                  <img
                    src={modalImage || activeProduct.image}
                    alt={activeProduct.name}
                    key={modalImage || activeProduct.image}
                    onError={() => {
                      if (modalImage && modalImage !== activeProduct.image) setModalImage(activeProduct.image);
                      else setFailedImage(activeProduct.image);
                    }}
                    referrerPolicy="no-referrer"
                    className="sf-main-photo"
                  />
                ) : (
                  <div className="flex h-64 w-full flex-1 items-center justify-center md:h-full">
                    <Flower2 className="h-12 w-12 text-[#77354D]" aria-hidden="true" />
                  </div>
                )}

                {activeProduct.gallery && activeProduct.gallery.length > 1 && (
                  <div className="flex gap-2 border-t border-[#EADFD3] bg-[#FBF8F3] p-2.5 overflow-x-auto">
                    {activeProduct.gallery.map((imgUrl, idx) => {
                      const activeThumb = (modalImage || activeProduct.image) === imgUrl;
                      return (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() => { setFailedImage(''); setModalImage(imgUrl); }}
                          aria-label={`${activeProduct.name} · ${document.documentElement.lang==='ru'?'Фото '+(idx+1):(idx+1)+'-rasm'}`}
                          className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                            activeThumb ? 'border-[#77354D]' : 'border-[#EADFD3] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-col p-4 sm:p-6 md:col-span-6">
                <div className="flex items-start justify-between gap-4 md:pr-10">
                  <div>
                    <p className="text-xs text-[#77354D] font-medium">
                      {tr(displayCategory(activeProduct))} · {tr(activeProduct.deliveryTime)}
                    </p>
                    <h3
                      id="pdp-title"
                      className="font-display mt-1 text-3xl font-semibold text-[#241C19]"
                    >
                      {activeProduct.name}
                    </h3>
                  </div>

                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#645A57]">
                  {tr(activeProduct.description)}
                </p>
                <aside role="note" className="mt-4 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-950">
                  <span className="grid size-10 shrink-0 -rotate-6 place-items-center rounded-xl border-2 border-white bg-amber-300 shadow-sm"><TriangleAlert size={24} aria-hidden="true"/></span>
                  <p><strong className="block mb-1">{tr("E’tibor bering")}</strong>{tr("Tabiiy gullarning rangi va shakli rasmdagidan biroz farq qilishi mumkin. Istasangiz, florist tayyor buket rasmini yuboradi.")}</p>
                </aside>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">{tr("Ranglar uyg‘unligi")}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeProduct.palette.map((swatch) => (
                      <div key={tr(swatch.name)} className="flex items-center gap-2 text-xs text-[#645A57]">
                        <span
                          className="h-4 w-4 inline-block shrink-0 rounded-full border border-black/20"
                          style={{backgroundColor: swatch.hex}}
                        />
                        <span>{tr(swatch.name)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">{tr("Buket o‘lchamini tanlang")}</p>
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    {activeProduct.sizes.map((size) => {
                      const isSelected = size.id === activeModalSize.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setModalSizeId(size.id)}
                          className={`sf-option flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                            isSelected
                              ? 'border-[#77354D] bg-[#F6E9EC]/60 text-[#241C19]'
                              : 'border-[#EADFD3] bg-[#F4EDE4]/60 text-[#645A57] hover:bg-white'
                          }`}
                        >
                          <span>
                            <span className="font-medium text-[#241C19]">{tr(size.label)}</span>{' '}
                            <span className="text-xs text-[#645A57]">· {tr(size.stemCount)}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            {size.originalPrice && size.originalPrice > size.price ? (
                              <>
                                <span className="rounded-md bg-[#F6E9EC] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#77354D]">
                                  {size.discountLabel || '-50%'}
                                </span>
                                <span className="tabular-nums text-xs text-[#645A57] line-through">
                                  {formatSom(size.originalPrice)}
                                </span>
                              </>
                            ) : null}
                            <span
                              className={`tabular-nums font-semibold ${
                                size.originalPrice && size.originalPrice > size.price
                                  ? 'text-[#77354D]'
                                  : 'text-[#241C19]'
                              }`}
                            >
                              {formatSom(size.price)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sf-earn-box" aria-live="polite">
                  <FlowerPoints amount={activeModalSize.price * modalQty}/>
                  <strong>{tr('Ball yig‘ing, bepul gul oling!')}</strong>
                  <small>{tr('Hisobingizga kirib xarid qiling. Ballar chegirmadan keyingi gul narxidan hisoblanadi.')}</small>
                </div>
                <div className="sf-purchase mt-3 flex items-center gap-3 border-t border-[#EADFD3] pt-5">
                  <div className="flex items-center rounded-xl border border-[#EADFD3] bg-white">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label={tr("Soni kamaytirish")}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-[#241C19] hover:bg-[#F4EDE4]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="tabular-nums w-8 text-center text-sm font-semibold">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                      aria-label={tr("Soni ko‘paytirish")}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-[#241C19] hover:bg-[#F4EDE4]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(activeProduct, activeModalSize, modalQty);
                      setActiveId(null);
                    }}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#77354D] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#59253A]"
                  >
                    <span className="tabular-nums">{tr(" Savatga qo‘shish · ")}{formatSom(activeModalSize.price * modalQty)}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}

