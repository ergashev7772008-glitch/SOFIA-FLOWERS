import {tr} from '../locale';
import {Gift,Gem, Tag, Flower2, ShoppingBag, UserRound} from 'lucide-react';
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
    {id: 'catalog', label: tr("Gullar"), icon: Flower2},
    {id:'sale',label:tr("Aksiya"),icon:Tag},
    {id:'free',label:tr("Bepul"),icon:Gift},
    {id:'premium',label:tr("Premium"),icon:Gem},
    {
      id: 'cart',
      label: tr("Savat"),
      icon: ShoppingBag,
    },
    {id: 'account', label: tr("Kabinet"), icon: UserRound},
  ];

  return (
    <nav
      aria-label={tr("Mini App menyusi")}
      className="sf-tabs fixed bottom-0 left-0 right-0 z-40 border-t border-[#EADFD3] bg-[#FBF8F3]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="relative mx-auto grid h-[64px] max-w-5xl grid-cols-6 items-center">
        <span className="sf-cursor" aria-hidden="true" style={{transform:'translateX('+tabs.findIndex(t=>t.id===activeTab)*100+'%)'}}/>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id} data-tab={tab.id}
              type="button" title={tab.label}
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[56px] touch-manipulation flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#77354D] ${
                isActive ? 'text-[#77354D]' : 'text-[#645A57] hover:text-[#241C19]'
              }`}
            >
              {tab.id==='cart' && cartCount>0 && <span className="absolute top-0 left-[55%] rounded-full px-1.5 bg-[#77354D] text-white text-[10px]">{cartCount>99?'99+':cartCount}</span>}
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.7} aria-hidden="true" />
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

