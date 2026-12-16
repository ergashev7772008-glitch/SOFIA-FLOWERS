import {matchesSearch} from '../data/search';
import {Check, Flower2, Minus, Plus, Search, X} from 'lucide-react';
import {useDeferredValue,useEffect, useMemo, useRef, useState} from 'react';
import exclamationMascot from '../assets/images/exclamation_3d_mascot_1796551093281.jpg';
import {
  CATEGORIES, displayCategory,
  formatSom,
  type BouquetCategory,
  type BouquetProduct,
  type BouquetSizeOption,
} from '../data/catalog';

interface CatalogSectionProps {
  products: BouquetProduct[];
  telegramUserFirstName?: string;
  onAddToCart: (product: BouquetProduct, size: BouquetSizeOption, quantity: number) => void;
}

export function CatalogSection({
  products,
  telegramUserFirstName,
  onAddToCart,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<BouquetCategory>('Bugungi vitrina');
  const [searchQuery, setSearchQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [failedImage, setFailedImage] = useState('');

  const [activeId, setActiveId] = useState<string | null>(null);
  const activeProduct = products.find(p => p.id === activeId);
  const [modalSizeId, setModalSizeId] = useState<string>('');
  const [modalQty, setModalQty] = useState<number>(1);
  const [modalImage, setModalImage] = useState<string>('');

  const query=useDeferredValue(searchQuery);
  const filteredProducts = useMemo(() => {
    return products.filter(product =>
      displayCategory(product) === selectedCategory &&
      matchesSearch(product, query));
  }, [products, selectedCategory, query]);

  const openModal = (product: BouquetProduct) => {
    const currentSize = product.sizes[0];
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
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="sf-heading">
          <p className="text-[13px] font-medium text-[#D95204]">
            {telegramUserFirstName
              ? `Salom, ${telegramUserFirstName} · Ish vaqti: 10:00 – 00:00`
              : 'Ish vaqti: 10:00 – 00:00 · 600 000 so‘mdan bepul yetkazish'}
          </p>
          <h1 className="font-display text-balance mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
            Gullar va mualliflik buketlari
          </h1>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 z-10 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5E56]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Gul yoki rang bo‘yicha qidirish..."
            aria-label="Gullar katalogidan qidirish"
            className="taste-surface min-h-[44px] w-full rounded-xl pl-10 pr-4 text-sm text-[#241C19] placeholder:text-[#6E5E56]/80 focus:border-[#DF1B62] focus:outline-none focus:ring-2 focus:ring-[#DF1B62]/20"
          />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Gul toifalari"
        className="sf-filters"
      >
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(category)}
              className={`taste-btn min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] ${
                isActive
                  ? 'bg-[#DF1B62] text-white'
                  : 'text-[#6E5E56] hover:bg-[#F4EDE4]/70 hover:text-[#241C19]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {products.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-9 w-9 text-[#DF1B62]" aria-hidden="true" />
          <h2 className="font-display mt-3 text-2xl font-semibold text-[#241C19]">
            Yangi mahsulotlar tez orada qo‘shiladi
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#6E5E56]">
            Tayyor buketlar katalogi yangilanmoqda. Siz yuboradigan gullar rasmlari va
            narxlari shu yerda ko‘rinadi.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-8 w-8 text-[#DF1B62]" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[#241C19]">
            So‘rovingiz bo‘yicha buket topilmadi
          </p>
          <p className="mt-1 text-sm text-[#6E5E56]">
            Barcha toifalarni ko‘rish uchun qidiruvni tozalang.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Bugungi vitrina');
              setSearchQuery('');
            }}
            className="taste-btn mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#C01453]"
          >
            Barcha gullarni ko‘rsatish
          </button>
        </div>
      ) : (
        <div key={selectedCategory} className="sf-grid mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {filteredProducts.map((product,i) => <button key={product.id} type="button" onClick={() => openModal(product)}
            aria-label={product.name + ' haqida batafsil'} className="taste-card sf-product overflow-hidden rounded-2xl bg-[#F4EDE4] focus-visible:ring-2 focus-visible:ring-[#DF1B62]">
            <img src={product.image} alt={product.name} loading={i<3?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} decoding="async" className="taste-photo aspect-[4/5] w-full object-cover" />
          </button>)}
        </div>
      )}

      <div
        role="note"
        aria-label="Muhim eslatma"
        className="taste-surface mt-6 mb-6 flex flex-col items-start gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
      >
        <div className="shrink-0 overflow-hidden rounded-2xl border border-[#EADFD3] bg-[#FBF8F3] p-1">
          <img
            src={exclamationMascot.src}
            alt="Muhim eslatma 3D belgisi"
            referrerPolicy="no-referrer"
            className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tracking-tight text-[#DF1B62]">
            Muhim:
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#241C19] sm:text-[15px]">
            Gullar tabiiy bo‘lgani sababli tayyor kompozitsiya rasmda ko‘rsatilganidan biroz farq qilishi mumkin. Mijoz so‘roviga ko‘ra, yetkazib berishdan oldin tayyor buket rasmini yuboramiz.
          </p>
        </div>
      </div>

      {activeProduct && activeModalSize && (
        <dialog
          ref={dialog}
          className="sf-bouquet"
          aria-labelledby="pdp-title"
          onCancel={() => setActiveId(null)}
          onClick={event => { if (event.target === event.currentTarget) setActiveId(null); }}
        >
          <button type="button" className="sf-close" onClick={() => setActiveId(null)} aria-label="Oynani yopish">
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
                    <Flower2 className="h-12 w-12 text-[#DF1B62]" aria-hidden="true" />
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
                          aria-label={`${activeProduct.name} ${idx + 1}-rasm`}
                          className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                            activeThumb ? 'border-[#DF1B62]' : 'border-[#EADFD3] opacity-75 hover:opacity-100'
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
                    <p className="text-xs text-[#D95204] font-medium">
                      {activeProduct.category} · {activeProduct.deliveryTime}
                    </p>
                    <h3
                      id="pdp-title"
                      className="font-display mt-1 text-3xl font-semibold text-[#241C19]"
                    >
                      {activeProduct.name}
                    </h3>
                  </div>

                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#6E5E56]">
                  {activeProduct.description}
                </p>
                <p className="mt-2 text-sm text-[#6E5E56]">❗ Tabiiy gullar rasmdan biroz farq qilishi mumkin. Istasangiz, florist tayyor buket rasmini yuboradi.</p>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">Ranglar uyg‘unligi</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeProduct.palette.map((swatch) => (
                      <div key={swatch.name} className="flex items-center gap-2 text-xs text-[#6E5E56]">
                        <span
                          className="h-4 w-4 inline-block shrink-0 rounded-full border border-black/20"
                          style={{backgroundColor: swatch.hex}}
                        />
                        <span>{swatch.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">Buket o‘lchamini tanlang</p>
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
                              ? 'border-[#DF1B62] bg-[#FCE7EF]/60 text-[#241C19]'
                              : 'border-[#EADFD3] bg-[#F4EDE4]/60 text-[#6E5E56] hover:bg-white'
                          }`}
                        >
                          <span>
                            <span className="font-medium text-[#241C19]">{size.label}</span>{' '}
                            <span className="text-xs text-[#6E5E56]">· {size.stemCount}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            {size.originalPrice && size.originalPrice > size.price ? (
                              <>
                                <span className="rounded-md bg-[#FFF0E4] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#D95204]">
                                  {size.discountLabel || '-50%'}
                                </span>
                                <span className="tabular-nums text-xs text-[#6E5E56] line-through">
                                  {formatSom(size.originalPrice)}
                                </span>
                              </>
                            ) : null}
                            <span
                              className={`tabular-nums font-semibold ${
                                size.originalPrice && size.originalPrice > size.price
                                  ? 'text-[#DF1B62]'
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

                <div className="sf-purchase mt-6 flex items-center gap-3 border-t border-[#EADFD3] pt-5">
                  <div className="flex items-center rounded-xl border border-[#EADFD3] bg-white">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label="Soni kamaytirish"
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
                      aria-label="Soni ko‘paytirish"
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
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#C01453]"
                  >
                    <span className="tabular-nums">
                      Savatga qo‘shish · {formatSom(activeModalSize.price * modalQty)}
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
