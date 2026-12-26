import React, { useMemo, useState } from 'react';
import { Calendar, Pencil } from 'lucide-react';
import { Language, Transaction } from '../types';
import { buildCashBookRows, computeDaySummary } from '../accounting';
import { formatDateDisplay, formatINR, getLabels, getModeLabel } from '../i18n';

interface CashBookViewProps {
  language: Language;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  transactions: Transaction[];
  openingBalances: Record<string, number>;
  onEditOpening: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const CashBookView: React.FC<CashBookViewProps> = ({
  language,
  selectedDate,
  onChangeDate,
  transactions,
  openingBalances,
  onEditOpening,
  onEditTransaction,
}) => {
  const t = getLabels(language);
  const [showNonCash, setShowNonCash] = useState(false);

  const daySummary = useMemo(
    () => computeDaySummary(selectedDate, transactions, openingBalances),
    [selectedDate, transactions, openingBalances]
  );

  const book = useMemo(
    () => buildCashBookRows(selectedDate, selectedDate, transactions, openingBalances, showNonCash),
    [selectedDate, transactions, openingBalances, showNonCash]
  );

  const txMap = useMemo(() => {
    const map = new Map<string, Transaction>();
    for (const tx of transactions) map.set(tx.id, tx);
    return map;
  }, [transactions]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {t.cashBookTitle}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{t.cashBookFormula}</p>
        </div>

        <label className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm cursor-pointer self-start sm:self-auto shrink-0">
          <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            className="bg-transparent outline-none font-medium text-slate-900 tabular-nums cursor-pointer"
          />
        </label>
      </div>

      {/* Formula Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-slate-500">{t.openingBalance}</span>
            <button
              type="button"
              onClick={onEditOpening}
              className="text-blue-700 hover:text-blue-900 p-1 rounded"
              aria-label={t.setOpening}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-bold text-slate-900">
            {formatINR(daySummary.openingCash)}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">+ {t.creditIn}</div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-bold text-emerald-700">
            {formatINR(daySummary.cashReceipt)}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">− {t.navPayment}</div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-bold text-red-700">
            {formatINR(daySummary.cashPayment)}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">− {t.navExpense}</div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-bold text-red-700">
            {formatINR(daySummary.cashExpense)}
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 rounded-2xl bg-blue-50 border border-blue-200 p-4">
          <div className="text-xs font-semibold text-blue-800">= {t.closingBalance}</div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-bold text-blue-900">
            {formatINR(daySummary.closingCash)}
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-900">
            {formatDateDisplay(selectedDate, language)}
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setShowNonCash(false)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                !showNonCash ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.allCashOnly}
            </button>
            <button
              type="button"
              onClick={() => setShowNonCash(true)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                showNonCash ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.showNonCash}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 text-left">
                <th className="py-2.5 px-4">{t.voucherNo}</th>
                <th className="py-2.5 px-4">{t.particularsCol}</th>
                <th className="py-2.5 px-4">{t.paymentMode}</th>
                <th className="py-2.5 px-4 text-right text-emerald-800">{t.creditIn}</th>
                <th className="py-2.5 px-4 text-right text-red-800">{t.debitOut}</th>
                <th className="py-2.5 px-4 text-right">{t.balance}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Opening Cash Row */}
              <tr className="bg-slate-50/50">
                <td className="py-3 px-4 font-mono text-xs text-slate-400">OPN</td>
                <td className="py-3 px-4 font-semibold text-slate-900">
                  {t.openingBalance} ({daySummary.isManualOpening ? t.manualEntry : t.carriedForward})
                </td>
                <td className="py-3 px-4 text-xs text-slate-500">{getModeLabel('Cash', language)}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">—</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">—</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                  {formatINR(book.openingCash)}
                </td>
              </tr>

              {book.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-slate-500">
                    {t.noCashMovements}
                  </td>
                </tr>
              ) : (
                book.rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => {
                      const original = txMap.get(row.id);
                      if (original) onEditTransaction(original);
                    }}
                    className={`cursor-pointer hover:bg-slate-50 transition-colors ${
                      row.affectsCash ? '' : 'opacity-65'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {row.voucherNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{row.partyName}</div>
                      <div className="text-xs text-slate-500">{row.particulars}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {getModeLabel(row.paymentMode, language)}
                      {!row.affectsCash && ' (Memo)'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                      {row.credit > 0 ? formatINR(row.credit) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-red-700 whitespace-nowrap">
                      {row.debit > 0 ? formatINR(row.debit) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {row.affectsCash ? formatINR(row.runningBalance) : '—'}
                    </td>
                  </tr>
                ))
              )}

              {/* Totals / Closing Cash Row */}
              <tr className="bg-slate-50 border-t border-slate-200 font-bold">
                <td colSpan={3} className="py-3 px-4 text-slate-900">
                  {t.closingBalance}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                  {formatINR(book.totalCredit)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-red-700 whitespace-nowrap">
                  {formatINR(book.totalDebit)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-800 whitespace-nowrap">
                  {formatINR(book.closingCash)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
