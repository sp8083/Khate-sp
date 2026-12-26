import React, { useMemo, useState } from 'react';
import { BookOpen, FileDown, FileSpreadsheet, Printer, Share2 } from 'lucide-react';
import { Language, ReportType, ShopProfile, Transaction } from '../types';
import { buildCashBookRows, summarizeRange } from '../accounting';
import {
  formatDateDisplay,
  formatINR,
  getCategoryLabel,
  getLabels,
  getModeLabel,
  getReportLabel,
  shiftDateISO,
} from '../i18n';
import { buildShareText, exportReportExcel, exportReportPDF } from '../exporters';

const REPORT_TYPES: ReportType[] = [
  'daily',
  'weekly',
  'monthly',
  'range',
  'receipt',
  'payment',
  'expense',
  'cashbook',
];

interface ReportsViewProps {
  language: Language;
  today: string;
  shopProfile: ShopProfile;
  transactions: Transaction[];
  openingBalances: Record<string, number>;
  onOpenCashBook: () => void;
  onNotify: (msg: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  language,
  today,
  shopProfile,
  transactions,
  openingBalances,
  onOpenCashBook,
  onNotify,
}) => {
  const t = getLabels(language);
  const [reportType, setReportType] = useState<ReportType>('daily');
  const [anchorDate, setAnchorDate] = useState(today);
  const [monthValue, setMonthValue] = useState(today.slice(0, 7));
  const [rangeFrom, setRangeFrom] = useState(shiftDateISO(today, -6));
  const [rangeTo, setRangeTo] = useState(today);

  const { fromDate, toDate } = useMemo(() => {
    if (reportType === 'daily') return { fromDate: anchorDate, toDate: anchorDate };
    if (reportType === 'weekly') return { fromDate: shiftDateISO(anchorDate, -6), toDate: anchorDate };
    if (reportType === 'monthly') {
      const [y, m] = monthValue.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      return {
        fromDate: `${monthValue}-01`,
        toDate: `${monthValue}-${String(lastDay).padStart(2, '0')}`,
      };
    }
    const start = rangeFrom <= rangeTo ? rangeFrom : rangeTo;
    const end = rangeFrom <= rangeTo ? rangeTo : rangeFrom;
    return { fromDate: start, toDate: end };
  }, [reportType, anchorDate, monthValue, rangeFrom, rangeTo]);

  const typeFilter =
    reportType === 'receipt' || reportType === 'payment' || reportType === 'expense'
      ? reportType
      : undefined;

  const summary = useMemo(
    () => summarizeRange(fromDate, toDate, transactions, openingBalances, typeFilter),
    [fromDate, toDate, transactions, openingBalances, typeFilter]
  );

  const cashBook = useMemo(
    () => buildCashBookRows(fromDate, toDate, transactions, openingBalances, false),
    [fromDate, toDate, transactions, openingBalances]
  );

  const handleExportPdf = () => {
    exportReportPDF({ reportType, fromDate, toDate, shopProfile, transactions, openingBalances });
  };

  const handleExportExcel = () => {
    exportReportExcel({ reportType, fromDate, toDate, shopProfile, transactions, openingBalances });
  };

  const handleShare = async () => {
    const text = buildShareText({
      reportType,
      fromDate,
      toDate,
      shopProfile,
      transactions,
      openingBalances,
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: `${shopProfile.shopName} — ${getReportLabel(reportType, language)}`, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      onNotify(t.copiedShare);
    } catch {
      onNotify(t.copiedShare);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const shopDisplay =
    language === 'hi' && shopProfile.shopNameHi.trim()
      ? shopProfile.shopNameHi
      : shopProfile.shopName;

  return (
    <div className="space-y-5">
      {/* Header & Mobile Cash Book Quick Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {t.reportsTitle}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatDateDisplay(fromDate, language)}
            {fromDate !== toDate ? ` – ${formatDateDisplay(toDate, language)}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCashBook}
          className="lg:hidden min-h-[42px] px-3.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold flex items-center justify-center gap-1.5 self-start shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          {t.openCashBook}
        </button>
      </div>

      {/* Report Type Selector (8 Reports) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4 no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {REPORT_TYPES.map((rt) => {
            const active = reportType === rt;
            return (
              <button
                key={rt}
                type="button"
                onClick={() => setReportType(rt)}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {getReportLabel(rt, language)}
              </button>
            );
          })}
        </div>

        {/* Date Controls */}
        <div className="flex flex-wrap items-end gap-3 pt-1">
          {(reportType === 'daily' || reportType === 'weekly') && (
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">
                {reportType === 'weekly' ? t.toDate : t.selectDate}
              </span>
              <input
                type="date"
                value={anchorDate}
                onChange={(e) => e.target.value && setAnchorDate(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-600"
              />
            </label>
          )}

          {reportType === 'monthly' && (
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">{t.selectMonth}</span>
              <input
                type="month"
                value={monthValue}
                onChange={(e) => e.target.value && setMonthValue(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-600"
              />
            </label>
          )}

          {reportType !== 'daily' && reportType !== 'weekly' && reportType !== 'monthly' && (
            <>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">{t.fromDate}</span>
                <input
                  type="date"
                  value={rangeFrom}
                  onChange={(e) => e.target.value && setRangeFrom(e.target.value)}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-600"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">{t.toDate}</span>
                <input
                  type="date"
                  value={rangeTo}
                  onChange={(e) => e.target.value && setRangeTo(e.target.value)}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-600"
                />
              </label>
            </>
          )}

          {/* Export Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <button
              type="button"
              onClick={handleExportPdf}
              className="min-h-[42px] px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              {t.exportPdf}
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="min-h-[42px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              {t.exportExcel}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              {t.shareReport}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              {t.printReport}
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Surface */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden print-surface">
        {/* Print-only Letterhead */}
        <div className="print-only pb-4 mb-4 border-b border-slate-300">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{shopDisplay}</h2>
              <p className="text-xs text-slate-600">
                {[shopProfile.address, shopProfile.phone, shopProfile.gstin ? `GSTIN: ${shopProfile.gstin}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-slate-900">{getReportLabel(reportType, language)}</div>
              <div className="text-xs text-slate-600">
                {formatDateDisplay(fromDate, language)}
                {fromDate !== toDate ? ` – ${formatDateDisplay(toDate, language)}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Report Summary Totals */}
        <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100 border-b border-slate-200">
          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">{t.openingBalance}</div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-slate-900">
              {formatINR(summary.openingBalance)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">{t.totalCashReceipt}</div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-emerald-700">
              {formatINR(summary.cashReceipt)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">{t.totalCashPayment}</div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-red-700">
              {formatINR(summary.cashPayment)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs font-medium text-slate-500">{t.totalExpenses}</div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-red-700">
              {formatINR(summary.cashExpense)}
            </div>
          </div>
          <div className="col-span-2 md:col-span-1 p-4 bg-blue-50/60">
            <div className="text-xs font-semibold text-blue-800">{t.closingBalance}</div>
            <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-blue-900">
              {formatINR(summary.closingBalance)}
            </div>
          </div>
        </div>

        {/* All Modes Sub-summary */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            {t.totalAllModes}:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">
              +{formatINR(summary.totalReceipt)}
            </strong>{' '}
            / <strong className="font-mono tabular-nums text-red-700">−{formatINR(summary.totalPayment + summary.totalExpense)}</strong>
          </span>
          <span className="font-mono tabular-nums">
            UPI {formatINR(summary.upiTotal)} · Bank {formatINR(summary.bankTotal)}
          </span>
        </div>

        {/* Transaction-wise Table */}
        <div className="overflow-x-auto">
          {reportType === 'cashbook' ? (
            <table className="w-full text-sm border-collapse min-w-[640px] print-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 text-left">
                  <th className="py-2.5 px-4">{t.date}</th>
                  <th className="py-2.5 px-4">{t.voucherNo}</th>
                  <th className="py-2.5 px-4">{t.particularsCol}</th>
                  <th className="py-2.5 px-4 text-right text-emerald-800">{t.creditIn}</th>
                  <th className="py-2.5 px-4 text-right text-red-800">{t.debitOut}</th>
                  <th className="py-2.5 px-4 text-right">{t.balance}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 text-xs text-slate-500">{formatDateDisplay(fromDate, language)}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-400">OPN</td>
                  <td className="py-2.5 px-4 font-semibold">{t.openingBalance}</td>
                  <td className="py-2.5 px-4 text-right">—</td>
                  <td className="py-2.5 px-4 text-right">—</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                    {formatINR(cashBook.openingCash)}
                  </td>
                </tr>
                {cashBook.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateDisplay(r.date, language)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {r.voucherNo}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-medium text-slate-900">{r.partyName}</span>
                      <span className="text-slate-500 text-xs"> · {r.particulars}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold whitespace-nowrap">
                      {r.credit > 0 ? formatINR(r.credit) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700 font-semibold whitespace-nowrap">
                      {r.debit > 0 ? formatINR(r.debit) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                      {formatINR(r.runningBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm border-collapse min-w-[680px] print-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 text-left">
                  <th className="py-2.5 px-4">{t.date}</th>
                  <th className="py-2.5 px-4">{t.voucherNo}</th>
                  <th className="py-2.5 px-4">{t.particularsCol}</th>
                  <th className="py-2.5 px-4">{t.paymentMode}</th>
                  <th className="py-2.5 px-4 text-right">{t.amount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-4 text-center text-sm text-slate-500">
                      {t.noMatches}
                    </td>
                  </tr>
                ) : (
                  summary.items.map((item) => {
                    const isReceipt = item.type === 'receipt';
                    const mainLabel =
                      item.type === 'expense' && item.category
                        ? `${getCategoryLabel(item.category, language)}${item.partyName && item.partyName !== item.category ? ` · ${item.partyName}` : ''}`
                        : item.partyName;
                    return (
                      <tr key={item.id}>
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateDisplay(item.date, language)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {item.voucherNo}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">{mainLabel}</div>
                          {item.description && (
                            <div className="text-xs text-slate-500">{item.description}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {getModeLabel(item.paymentMode, language)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            isReceipt ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isReceipt ? `+${formatINR(item.amount)}` : `−${formatINR(item.amount)}`}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Print-only Signatory Footer */}
        <div className="print-only pt-10 px-4 pb-2 flex justify-between text-xs text-slate-600">
          <span>Prepared by: {shopProfile.ownerName || shopDisplay}</span>
          <span>Authorized Signatory</span>
        </div>
      </div>
    </div>
  );
};
