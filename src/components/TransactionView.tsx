import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Language,
  PAYMENT_MODES,
  PaymentMode,
  Transaction,
  TransactionType,
} from '../types';
import {
  formatDateDisplay,
  formatINR,
  getCategoryLabel,
  getLabels,
  getModeLabel,
} from '../i18n';
import { generateVoucherNo } from '../db';

export interface TransactionDraft {
  type: TransactionType;
  date: string;
  partyName: string;
  category?: ExpenseCategory;
  description: string;
  paymentMode: PaymentMode;
  amount: number;
  notes: string;
}

interface TransactionViewProps {
  type: TransactionType;
  language: Language;
  defaultDate: string;
  transactions: Transaction[];
  editingTx: Transaction | null;
  onClearEdit: () => void;
  onSubmitDraft: (draft: TransactionDraft, editingId?: string) => boolean;
  onRequestEdit: (tx: Transaction) => void;
  onRequestDelete: (tx: Transaction) => void;
}

export const TransactionView: React.FC<TransactionViewProps> = ({
  type,
  language,
  defaultDate,
  transactions,
  editingTx,
  onClearEdit,
  onSubmitDraft,
  onRequestEdit,
  onRequestDelete,
}) => {
  const t = getLabels(language);
  const isReceipt = type === 'receipt';
  const isExpense = type === 'expense';

  const [date, setDate] = useState(defaultDate);
  const [partyName, setPartyName] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Tea / Food');
  const [description, setDescription] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [amountInput, setAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'All' | PaymentMode>('All');

  useEffect(() => {
    if (editingTx && editingTx.type === type) {
      setDate(editingTx.date);
      setPartyName(editingTx.partyName);
      setCategory(editingTx.category || 'Other Expenses');
      setDescription(editingTx.description);
      setPaymentMode(editingTx.paymentMode);
      setAmountInput(String(editingTx.amount));
      setNotes(editingTx.notes);
      setFormError(null);
    } else {
      setDate(defaultDate);
      setPartyName('');
      setCategory('Tea / Food');
      setDescription('');
      setPaymentMode('Cash');
      setAmountInput('');
      setNotes('');
      setFormError(null);
    }
  }, [editingTx, type, defaultDate]);

  const nextVoucher = useMemo(() => {
    if (editingTx && editingTx.type === type) return editingTx.voucherNo;
    return generateVoucherNo(type, transactions);
  }, [editingTx, type, transactions]);

  const typeItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => tx.type === type)
      .filter((tx) => (modeFilter === 'All' ? true : tx.paymentMode === modeFilter))
      .filter((tx) => {
        if (!q) return true;
        return (
          tx.partyName.toLowerCase().includes(q) ||
          tx.voucherNo.toLowerCase().includes(q) ||
          tx.description.toLowerCase().includes(q) ||
          tx.date.includes(q) ||
          String(tx.amount).includes(q) ||
          (tx.category ? tx.category.toLowerCase().includes(q) : false)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });
  }, [transactions, type, modeFilter, searchQuery]);

  const filteredTotal = useMemo(
    () => typeItems.reduce((sum, item) => sum + item.amount, 0),
    [typeItems]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amountInput.replace(/,/g, '').trim());
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError(t.requiredDate);
      return;
    }
    if (!isExpense && !partyName.trim()) {
      setFormError(t.requiredParty);
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError(t.invalidAmount);
      return;
    }

    const finalParty = isExpense
      ? partyName.trim() || category
      : partyName.trim();

    const saved = onSubmitDraft(
      {
        type,
        date,
        partyName: finalParty,
        category: isExpense ? category : undefined,
        description: description.trim(),
        paymentMode,
        amount: Math.round(parsedAmount * 100) / 100,
        notes: notes.trim(),
      },
      editingTx && editingTx.type === type ? editingTx.id : undefined
    );

    if (!saved) {
      return;
    }

    setFormError(null);
    if (!editingTx) {
      setPartyName('');
      setDescription('');
      setAmountInput('');
      setNotes('');
    }
  };

  const title = isReceipt ? t.receiptTitle : isExpense ? t.expenseTitle : t.paymentTitle;
  const saveLabel =
    editingTx && editingTx.type === type
      ? t.updateEntry
      : isReceipt
        ? t.saveReceipt
        : isExpense
          ? t.saveExpense
          : t.savePayment;
  const btnBg = isReceipt
    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
    : 'bg-red-600 hover:bg-red-700 text-white';
  const amountColor = isReceipt ? 'text-emerald-700' : 'text-red-700';

  const inputBase =
    'w-full min-h-[46px] px-3.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-0.5 text-xs text-slate-500">
          {paymentMode !== 'Cash'
            ? t.nonCashNote
            : isReceipt
              ? language === 'hi'
                ? 'नकद जमा से कैश बैलेंस बढ़ता है।'
                : 'Cash receipt increases physical cash balance.'
              : language === 'hi'
                ? 'नकद भुगतान / खर्च से कैश बैलेंस घटता है।'
                : 'Cash payment and expense reduce physical cash balance.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
        >
          {editingTx && editingTx.type === type && (
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="text-xs font-semibold text-blue-700">
                {t.editingVoucher}: <span className="font-mono">{editingTx.voucherNo}</span>
              </div>
              <button
                type="button"
                onClick={onClearEdit}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                {t.cancelEdit}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">{t.date}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={`${inputBase} tabular-nums`}
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {isReceipt ? t.receiptNo : isExpense ? t.voucherNo : t.paymentVoucherNo}
              </span>
              <input
                type="text"
                readOnly
                value={nextVoucher}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono font-semibold text-slate-700 tabular-nums"
              />
            </label>
          </div>

          {isExpense && (
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {t.expenseCategory}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className={inputBase}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat, language)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              {isReceipt ? t.customerName : isExpense ? t.expenseParty : t.paidTo}
            </span>
            <input
              type="text"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              required={!isExpense}
              placeholder={
                isReceipt
                  ? language === 'hi'
                    ? 'जैसे: वर्मा इलेक्ट्रिकल्स'
                    : 'e.g. Verma Electricals'
                  : isExpense
                    ? language === 'hi'
                      ? 'जैसे: शर्मा टी स्टॉल'
                      : 'e.g. Local Tea Stall / Staff'
                    : language === 'hi'
                      ? 'जैसे: पॉलीकैब डिस्ट्रीब्यूटर'
                      : 'e.g. Polycab Distributor'
              }
              className={inputBase}
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{t.particulars}</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isExpense
                  ? language === 'hi'
                    ? 'जैसे: माल उतारने की मजदूरी'
                    : 'e.g. Unloading 10 cable boxes'
                  : language === 'hi'
                    ? 'जैसे: वायर कॉइल / स्विच / पंखे'
                    : 'e.g. Wires, switches, MCBs, fans'
              }
              className={inputBase}
            />
          </label>

          {/* Payment Mode Segmented Buttons */}
          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{t.paymentMode}</span>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((mode) => {
                const active = paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {getModeLabel(mode, language)}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{t.amount}</span>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-500">
                ₹
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[52px] pl-8 pr-4 rounded-xl bg-white border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-xl font-mono font-bold text-slate-900 tabular-nums"
              />
            </div>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{t.notes}</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={language === 'hi' ? 'बिल नं., UPI रेफरेंस आदि' : 'Bill no., UPI ref, etc.'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-900 placeholder:text-slate-400 resize-none"
            />
          </label>

          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <button
            type="submit"
            className={`w-full min-h-[50px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${btnBg}`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            {saveLabel}
          </button>
        </form>

        {/* Searchable & Filterable List */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                {(['All', ...PAYMENT_MODES] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeFilter(m)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      modeFilter === m
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m === 'All' ? t.allModes : getModeLabel(m, language)}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-500">
                {typeItems.length} ·{' '}
                <span className={`font-mono tabular-nums font-bold ${amountColor}`}>
                  {formatINR(filteredTotal)}
                </span>
              </div>
            </div>
          </div>

          {typeItems.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {searchQuery || modeFilter !== 'All' ? t.noMatches : t.noEntriesYet}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {typeItems.map((tx) => (
                <div
                  key={tx.id}
                  className="px-4 py-3.5 hover:bg-slate-50/70 transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {isExpense && tx.category ? getCategoryLabel(tx.category, language) : tx.partyName}
                      {isExpense && tx.partyName && tx.partyName !== tx.category ? (
                        <span className="font-normal text-slate-500"> · {tx.partyName}</span>
                      ) : null}
                    </div>
                    {tx.description && (
                      <div className="mt-0.5 text-xs text-slate-600 truncate">{tx.description}</div>
                    )}
                    <div className="mt-1 text-xs text-slate-500">
                      <span className="font-mono">{tx.voucherNo}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{formatDateDisplay(tx.date, language)}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{getModeLabel(tx.paymentMode, language)}</span>
                      {tx.notes && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{tx.notes}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className={`font-mono tabular-nums text-sm font-bold ${amountColor}`}>
                      {isReceipt ? `+${formatINR(tx.amount)}` : `−${formatINR(tx.amount)}`}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onRequestEdit(tx)}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                        aria-label={t.edit}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(tx)}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                        aria-label={t.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
