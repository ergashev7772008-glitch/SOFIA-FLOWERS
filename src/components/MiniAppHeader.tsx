import {tr} from '../locale';
import {useEffect, useRef} from 'react';
import {MapPin, Phone, ShoppingBag} from 'lucide-react';

export type MiniAppTab = 'free' | 'catalog' | 'sale' | 'premium' | 'cart' | 'admin' | 'account';

interface MiniAppHeaderProps {
  lang:string;
  selectLanguage:(value:string)=>void;
  activeTab: MiniAppTab;
  onSelectTab: (tab: MiniAppTab) => void;
  cartCount: number;
}

export function MiniAppHeader({
  activeTab,lang,selectLanguage,
  onSelectTab,
  cartCount,
}: MiniAppHeaderProps) {
  const taps = useRef({count: 0, last: 0});
  const brand = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function reset(event: MouseEvent) {
      if (!brand.current?.contains(event.target as Node)) taps.current.count = 0;
    }
    document.addEventListener('click', reset, true);
    return () => document.removeEventListener('click', reset, true);
  }, []);
  function pressBrand() {
    const now = performance.now();
    const count = now - taps.current.last <= 700 ? taps.current.count + 1 : 1;
    taps.current = {count: count === 5 ? 0 : count, last: now};
    if (count === 5) onSelectTab('admin');
    else onSelectTab('catalog');
  }
  return (
    <header className="sticky top-0 z-30 border-b border-[#EADFD3] bg-[#FBF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-5xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex items-baseline gap-3 min-w-0">
          <button
            type="button"
            ref={brand} onClick={pressBrand}
            className="touch-manipulation select-none font-display text-xl font-semibold tracking-wider text-[#241C19] whitespace-nowrap shrink-0 sm:text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#77354D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3] rounded-sm"
          >
            <img className="sf-logo" src="/sofia-ink.svg" alt="SOFIA FLOWERS" width="144" height="59" />
          </button>
          <span className="hidden text-xs font-medium text-[#645A57] sm:inline whitespace-nowrap">
            10:00 – 00:00
          </span>
          <a
            href="https://maps.app.goo.gl/ydCEmGbWzZY5w9Sy7"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#77354D] hover:underline whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr("Manzil")}</span>
          </a>
          <a
            href="tel:+998930700909"
            className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-[#241C19] hover:text-[#77354D] whitespace-nowrap"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+998 93 070 09 09</span>
          </a>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button className="sf-language rounded-full border border-rose-200 px-3 py-2 text-xs font-bold text-[#77354D]" aria-label={lang==='uz'?'Русский':'O‘zbekcha'} onClick={()=>selectLanguage(lang==='uz'?'ru':'uz')}>{lang==='uz'?'RU':'UZ'}</button>
          <button
            type="button"
            aria-label={tr('Savat')+' · '+cartCount}
            onClick={() => onSelectTab('cart')}
            className={`taste-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#77354D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3] ${
              activeTab === 'cart'
                ? 'bg-[#77354D] text-white'
                : 'bg-[#77354D] text-white hover:bg-[#59253A]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{tr("Savat")}</span>
            <span key={cartCount} className="sf-count tabular-nums font-semibold">({cartCount>99?'99+':cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}

