import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Download,
  Pencil,
  ReceiptIndianRupee,
  Share2,
  Wallet,
} from 'lucide-react';
import { downloadAndroidSourceZip } from '../androidProject';
import { AppTab, DaySummary, Language, ShopProfile, Transaction } from '../types';
import {
  formatDateDisplay,
  formatINR,
  getCategoryLabel,
  getLabels,
  getModeLabel,
} from '../i18n';

interface DashboardViewProps {
  language: Language;
  today: string;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  shopProfile: ShopProfile;
  daySummary: DaySummary;
  monthTotals: {
    totalReceipt: number;
    totalPayment: number;
    totalExpense: number;
  };
  recentTransactions: Transaction[];
  hasAnyTransactions: boolean;
  onNavigate: (tab: AppTab) => void;
  onEditOpening: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onLoadSampleData: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  language,
  today,
  selectedDate,
  onChangeDate,
  shopProfile,
  daySummary,
  monthTotals,
  recentTransactions,
  hasAnyTransactions,
  onNavigate,
  onEditOpening,
  onEditTransaction,
  onLoadSampleData,
}) => {
  const t = getLabels(language);
  const shopDisplay =
    language === 'hi' && shopProfile.shopNameHi.trim()
      ? shopProfile.shopNameHi
      : shopProfile.shopName;

  const isToday = selectedDate === today;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
            {shopDisplay}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t.appSubtitle} · {formatDateDisplay(selectedDate, language)}
          </p>
        </div>

        <label className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 cursor-pointer hover:border-slate-300 transition-colors self-start sm:self-auto shrink-0">
          <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            className="bg-transparent outline-none font-medium text-slate-900 tabular-nums cursor-pointer"
            aria-label={t.selectDate}
          />
        </label>
      </div>

      {/* Primary Focal Card: Today's Closing Cash + Opening Cash */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:items-center">
          <div className="md:col-span-6">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Wallet className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{t.todayClosingCash}</span>
              {!isToday && <span>· {formatDateDisplay(selectedDate, language)}</span>}
            </div>
            <div
              className={`mt-2 font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight ${
                daySummary.closingCash < 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {formatINR(daySummary.closingCash)}
            </div>
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              {formatINR(daySummary.openingCash)} + {formatINR(daySummary.cashReceipt)} −{' '}
              {formatINR(daySummary.cashPayment)} − {formatINR(daySummary.cashExpense)}
            </p>
          </div>

          <div className="md:col-span-6 md:border-l md:border-slate-100 md:pl-6 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">{t.todayOpeningCash}</div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900">
                  {formatINR(daySummary.openingCash)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {daySummary.isManualOpening ? t.manualEntry : t.carriedForward}
                </div>
              </div>
              <button
                type="button"
                onClick={onEditOpening}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-blue-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                {t.setOpening}
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('receipt')}
                className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                {t.addReceipt}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('payment')}
                className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                {t.addPayment}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Required Summary Cards Grid (Receipts / Payments / Expenses / Monthly Totals) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('receipt')}
          className="text-left rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 p-4 transition-colors"
        >
          <div className="text-xs font-medium text-slate-600">{t.todayCashReceipt}</div>
          <div className="mt-2 font-mono tabular-nums text-lg sm:text-xl font-bold text-emerald-700">
            {formatINR(daySummary.cashReceipt, true)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t.allModes}: <span className="font-mono tabular-nums">{formatINR(daySummary.totalReceipt)}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payment')}
          className="text-left rounded-2xl bg-white border border-slate-200 hover:border-red-300 p-4 transition-colors"
        >
          <div className="text-xs font-medium text-slate-600">{t.todayCashPayment}</div>
          <div className="mt-2 font-mono tabular-nums text-lg sm:text-xl font-bold text-red-700">
            {daySummary.cashPayment > 0 ? `−${formatINR(daySummary.cashPayment)}` : formatINR(0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t.allModes}: <span className="font-mono tabular-nums">{formatINR(daySummary.totalPayment)}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('expense')}
          className="text-left rounded-2xl bg-white border border-slate-200 hover:border-red-300 p-4 transition-colors"
        >
          <div className="text-xs font-medium text-slate-600">{t.todayExpenses}</div>
          <div className="mt-2 font-mono tabular-nums text-lg sm:text-xl font-bold text-red-700">
            {daySummary.cashExpense > 0 ? `−${formatINR(daySummary.cashExpense)}` : formatINR(0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t.allModes}: <span className="font-mono tabular-nums">{formatINR(daySummary.totalExpense)}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left rounded-2xl bg-white border border-slate-200 hover:border-blue-300 p-4 transition-colors"
        >
          <div className="text-xs font-medium text-slate-600">{t.totalMonthlyReceipt}</div>
          <div className="mt-2 font-mono tabular-nums text-lg sm:text-xl font-bold text-emerald-700">
            {formatINR(monthTotals.totalReceipt)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {selectedDate.slice(0, 7)} · Cash + UPI + Bank
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="col-span-2 lg:col-span-1 text-left rounded-2xl bg-white border border-slate-200 hover:border-blue-300 p-4 transition-colors"
        >
          <div className="text-xs font-medium text-slate-600">{t.totalMonthlyPayment}</div>
          <div className="mt-2 font-mono tabular-nums text-lg sm:text-xl font-bold text-red-700">
            {formatINR(monthTotals.totalPayment + monthTotals.totalExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {selectedDate.slice(0, 7)} · Pay + Exp
          </div>
        </button>
      </div>

      {/* Quick Links & Non-Cash Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{t.digitalBreakdown}</h2>
            <p className="mt-1 text-xs text-slate-500">{t.nonCashNote}</p>
            <div className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-600">UPI {t.navReceipt} / {t.navPayment}</span>
                <span className="font-mono tabular-nums font-medium">
                  <span className="text-emerald-700">+{formatINR(daySummary.upiReceipt)}</span>
                  <span className="mx-1.5 text-slate-300">/</span>
                  <span className="text-red-700">−{formatINR(daySummary.upiPayment + daySummary.upiExpense)}</span>
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-600">Bank {t.navReceipt} / {t.navPayment}</span>
                <span className="font-mono tabular-nums font-medium">
                  <span className="text-emerald-700">+{formatINR(daySummary.bankReceipt)}</span>
                  <span className="mx-1.5 text-slate-300">/</span>
                  <span className="text-red-700">−{formatINR(daySummary.bankPayment + daySummary.bankExpense)}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('expense')}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ReceiptIndianRupee className="w-4 h-4 text-red-600 shrink-0" />
              {t.addExpense}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cashbook')}
              className="min-h-[44px] px-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              {t.openCashBook}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => downloadAndroidSourceZip()}
              className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11.5px] font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              {language === 'hi' ? 'Android ZIP' : 'Android ZIP'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `${shopDisplay} – Daily Khata App\nOpen in Chrome on Android and tap Install App to use offline:\n${typeof window !== 'undefined' ? window.location.origin : ''}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11.5px] font-semibold text-emerald-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              {language === 'hi' ? 'WhatsApp शेयर' : 'WhatsApp Share'}
            </a>
          </div>
        </div>

        {/* Recent Transactions / Empty State */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">{t.recentTransactions}</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap"
            >
              {t.viewAll}
            </button>
          </div>

          {!hasAnyTransactions ? (
            <div className="p-6 sm:p-8 text-center flex-1 flex flex-col items-center justify-center">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">{t.emptyTitle}</h3>
              <p className="mt-1 text-sm text-slate-500 max-w-md">{t.emptySubtitle}</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onEditOpening}
                  className="min-h-[44px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {t.setOpening}
                </button>
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {t.loadSampleData}
                </button>
              </div>
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">{t.noEntriesYet}</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.slice(0, 6).map((tx) => {
                const isReceipt = tx.type === 'receipt';
                const label =
                  tx.type === 'expense'
                    ? getCategoryLabel(tx.category, language) || tx.partyName
                    : tx.partyName;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{label}</div>
                      <div className="mt-0.5 text-xs text-slate-500 truncate">
                        <span className="font-mono">{tx.voucherNo}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{formatDateDisplay(tx.date, language)}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{getModeLabel(tx.paymentMode, language)}</span>
                      </div>
                    </div>
                    <div
                      className={`font-mono tabular-nums text-sm font-bold shrink-0 ${
                        isReceipt ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isReceipt ? `+${formatINR(tx.amount)}` : `−${formatINR(tx.amount)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
