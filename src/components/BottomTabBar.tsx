import {Gem, Tag, Flower2, ShoppingBag, UserRound} from 'lucide-react';
import type {MiniAppTab} from './MiniAppHeader';

interface BottomTabBarProps {
  activeTab: MiniAppTab;
  onSelectTab: (tab: MiniAppTab) => void;
  cartCount: number;
}

export function BottomTabBar({
  activeTab,
  onSelectTab,
  cartCount,
}: BottomTabBarProps) {
  const tabs: Array<{
    id: MiniAppTab;
    label: string;
    icon: typeof Flower2;
  }> = [
    {id: 'catalog', label: 'Vitrina', icon: Flower2},
    {id:'sale',label:'Aksiya',icon:Tag},
    {id:'premium',label:'Premium',icon:Gem},
    {
      id: 'cart',
      label: 'Savat',
      icon: ShoppingBag,
    },
    {id: 'account', label: 'Kabinet', icon: UserRound},
  ];

  return (
    <nav
      aria-label="Mini App menyusi"
      className="sf-tabs fixed bottom-0 left-0 right-0 z-40 border-t border-[#EADFD3] bg-[#FBF8F3]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="relative mx-auto grid h-[64px] max-w-5xl grid-cols-5 items-center">
        <span className="sf-cursor" aria-hidden="true" style={{transform:'translateX('+tabs.findIndex(t=>t.id===activeTab)*100+'%)'}}/>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[56px] touch-manipulation flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DF1B62] ${
                isActive ? 'text-[#DF1B62]' : 'text-[#6E5E56] hover:text-[#241C19]'
              }`}
            >
              {tab.id==='cart' && cartCount>0 && <span className="absolute top-0 left-[55%] rounded-full px-1.5 bg-[#ffc2e8] text-[#320e20] text-[10px]">{cartCount>99?'99+':cartCount}</span>}
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
              <span className="mt-1 text-[12px] font-medium tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
