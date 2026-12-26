import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  FileBarChart2,
  Home,
  ReceiptIndianRupee,
  Settings,
  WifiOff,
  Download,
} from 'lucide-react';
import { AppTab, Language, ShopProfile } from '../types';
import { getLabels } from '../i18n';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface LayoutProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  shopProfile: ShopProfile;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  language,
  onToggleLanguage,
  shopProfile,
  onOpenSettings,
  children,
}) => {
  const t = getLabels(language);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const shopDisplay =
    language === 'hi' && shopProfile.shopNameHi.trim()
      ? shopProfile.shopNameHi
      : shopProfile.shopName || t.appName;

  const mobileNavItems: Array<{
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeColor: string;
  }> = [
    { id: 'home', label: t.navHome, icon: Home, activeColor: 'text-blue-700' },
    { id: 'receipt', label: t.navReceipt, icon: ArrowDownLeft, activeColor: 'text-emerald-700' },
    { id: 'payment', label: t.navPayment, icon: ArrowUpRight, activeColor: 'text-red-700' },
    { id: 'expense', label: t.navExpense, icon: ReceiptIndianRupee, activeColor: 'text-red-700' },
    { id: 'reports', label: t.navReports, icon: FileBarChart2, activeColor: 'text-blue-700' },
  ];

  const desktopNavItems = [
    ...mobileNavItems.slice(0, 4),
    { id: 'cashbook' as AppTab, label: t.navCashBook, icon: BookOpen, activeColor: 'text-blue-700' },
    mobileNavItems[4],
  ];

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30 no-print">
        <div className="px-5 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-lg shrink-0">
              ₹
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-slate-900 truncate">
                {t.appName}
              </div>
              <div className="text-xs text-slate-500 truncate">{shopDisplay}</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const activeBg =
              item.id === 'receipt'
                ? 'bg-emerald-50 text-emerald-800'
                : item.id === 'payment' || item.id === 'expense'
                  ? 'bg-red-50 text-red-800'
                  : 'bg-blue-50 text-blue-800';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? `${activeBg} font-semibold` : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2.5">
          {/* Language Toggle */}
          <div
            className="grid grid-cols-2 p-1 rounded-xl bg-slate-100"
            role="group"
            aria-label={t.languageLabel}
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('hi')}
              className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                language === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[40px] px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              {t.installApp}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2.5 transition-colors whitespace-nowrap"
          >
            <Settings className="w-4 h-4 shrink-0 text-slate-500" />
            <span className="truncate">{t.navSettings}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top App Bar (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 flex items-center justify-between gap-2 safe-pt no-print">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2 min-w-0"
        >
          <span className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
            ₹
          </span>
          <span className="text-sm font-bold tracking-tight text-slate-900 truncate">
            {t.appName}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`min-h-[30px] px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('hi')}
              className={`min-h-[30px] px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                language === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              हिं
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label={t.navSettings}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs font-medium text-amber-900 flex items-center justify-center gap-2 no-print">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10 min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (60px — aggregate sticky = 112px <= 15% of mobile height) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center safe-pb no-print"
        aria-label="Bottom navigation"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active =
            activeTab === item.id || (item.id === 'reports' && activeTab === 'cashbook');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? item.activeColor : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              <span
                className={`text-[10.5px] leading-tight whitespace-nowrap truncate max-w-[68px] ${
                  active ? 'font-bold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
