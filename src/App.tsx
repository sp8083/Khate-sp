/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AppTab, KhataBackup, Language, ShopProfile, Transaction } from './types';
import {
  DEFAULT_SHOP_PROFILE,
  buildSampleElectricalShopData,
  createId,
  findPossibleDuplicate,
  generateVoucherNo,
  loadPersistedState,
  removeTransaction,
  saveAllState,
  saveMetaOnly,
  saveTransaction,
} from './db';
import { computeDaySummary, computeMonthTotals } from './accounting';
import { getLabels, getTodayISO } from './i18n';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { TransactionDraft, TransactionView } from './components/TransactionView';
import { CashBookView } from './components/CashBookView';
import { ReportsView } from './components/ReportsView';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ConfirmDialog } from './components/ConfirmDialog';

export default function App() {
  const today = useMemo(() => getTodayISO(), []);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [language, setLanguage] = useState<Language>('en');
  const [selectedDate, setSelectedDate] = useState(today);
  const [shopProfile, setShopProfile] = useState<ShopProfile>(DEFAULT_SHOP_PROFILE);
  const [openingBalances, setOpeningBalances] = useState<Record<string, number>>({});
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openingModalOpen, setOpeningModalOpen] = useState(false);
  const [openingInput, setOpeningInput] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [duplicateDraft, setDuplicateDraft] = useState<{
    draft: TransactionDraft;
    editingId?: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const t = getLabels(language);

  useEffect(() => {
    let active = true;
    loadPersistedState().then((state) => {
      if (!active) return;
      setTransactions(state.transactions);
      setShopProfile(state.shopProfile);
      setOpeningBalances(state.openingBalances);
      setLanguage(state.language);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const daySummary = useMemo(
    () => computeDaySummary(selectedDate, transactions, openingBalances),
    [selectedDate, transactions, openingBalances]
  );

  const monthTotals = useMemo(
    () => computeMonthTotals(selectedDate.slice(0, 7), transactions),
    [selectedDate, transactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...transactions].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      }),
    [transactions]
  );

  const handleToggleLanguage = (lang: Language) => {
    setLanguage(lang);
    saveMetaOnly(shopProfile, openingBalances, lang, transactions);
  };

  const handleSaveProfile = (profile: ShopProfile) => {
    setShopProfile(profile);
    saveMetaOnly(profile, openingBalances, language, transactions);
  };

  const commitDraft = (draft: TransactionDraft, editingId?: string) => {
    const now = Date.now();
    if (editingId) {
      const existing = transactions.find((item) => item.id === editingId);
      if (!existing) return;
      const updated: Transaction = {
        ...existing,
        date: draft.date,
        partyName: draft.partyName,
        category: draft.category,
        description: draft.description,
        paymentMode: draft.paymentMode,
        amount: draft.amount,
        notes: draft.notes,
        updatedAt: now,
      };
      const next = transactions.map((item) => (item.id === editingId ? updated : item));
      setTransactions(next);
      setEditingTx(null);
      saveTransaction(updated);
      saveMetaOnly(shopProfile, openingBalances, language, next);
      notify(t.updatedToast);
    } else {
      const created: Transaction = {
        id: createId(),
        type: draft.type,
        voucherNo: generateVoucherNo(draft.type, transactions),
        date: draft.date,
        partyName: draft.partyName,
        category: draft.category,
        description: draft.description,
        paymentMode: draft.paymentMode,
        amount: draft.amount,
        notes: draft.notes,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...transactions, created];
      setTransactions(next);
      saveTransaction(created);
      saveMetaOnly(shopProfile, openingBalances, language, next);
      notify(t.savedToast);
    }
  };

  const handleSubmitDraft = (draft: TransactionDraft, editingId?: string): boolean => {
    const possibleDup = findPossibleDuplicate(draft, transactions, editingId);
    if (possibleDup) {
      setDuplicateDraft({ draft, editingId });
      return false;
    }
    commitDraft(draft, editingId);
    return true;
  };

  const handleRequestEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setActiveTab(tx.type);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const next = transactions.filter((item) => item.id !== deleteTarget.id);
    setTransactions(next);
    if (editingTx?.id === deleteTarget.id) setEditingTx(null);
    removeTransaction(deleteTarget.id);
    saveMetaOnly(shopProfile, openingBalances, language, next);
    setDeleteTarget(null);
    notify(t.deletedToast);
  };

  const handleOpenOpeningModal = () => {
    setOpeningInput(String(daySummary.openingCash));
    setOpeningModalOpen(true);
  };

  const handleSaveOpening = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(openingInput.replace(/,/g, '').trim());
    if (!Number.isFinite(val) || val < 0) return;
    const next = { ...openingBalances, [selectedDate]: Math.round(val * 100) / 100 };
    setOpeningBalances(next);
    saveMetaOnly(shopProfile, next, language, transactions);
    setOpeningModalOpen(false);
    notify(t.savedToast);
  };

  const handleResetOpeningToCarryForward = () => {
    const next = { ...openingBalances };
    delete next[selectedDate];
    setOpeningBalances(next);
    saveMetaOnly(shopProfile, next, language, transactions);
    setOpeningModalOpen(false);
    notify(t.updatedToast);
  };

  const handleLoadSampleData = () => {
    const sample = buildSampleElectricalShopData();
    setTransactions(sample.transactions);
    setOpeningBalances(sample.openingBalances);
    saveAllState({
      transactions: sample.transactions,
      openingBalances: sample.openingBalances,
      shopProfile,
      language,
    });
    setSettingsOpen(false);
    notify(t.savedToast);
  };

  const handleRestoreBackup = (backup: KhataBackup) => {
    setTransactions(backup.transactions);
    setOpeningBalances(backup.openingBalances);
    setShopProfile(backup.shopProfile);
    saveAllState({
      transactions: backup.transactions,
      openingBalances: backup.openingBalances,
      shopProfile: backup.shopProfile,
      language,
    });
  };

  const handleConfirmClearAll = () => {
    setTransactions([]);
    setOpeningBalances({});
    setEditingTx(null);
    saveAllState({
      transactions: [],
      openingBalances: {},
      shopProfile,
      language,
    });
    setClearConfirmOpen(false);
    setSettingsOpen(false);
    notify(t.deletedToast);
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab !== editingTx?.type) setEditingTx(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-blue-700 text-white font-bold flex items-center justify-center text-lg">
          ₹
        </div>
      </div>
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      language={language}
      onToggleLanguage={handleToggleLanguage}
      shopProfile={shopProfile}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      {activeTab === 'home' && (
        <DashboardView
          language={language}
          today={today}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          shopProfile={shopProfile}
          daySummary={daySummary}
          monthTotals={monthTotals}
          recentTransactions={recentTransactions}
          hasAnyTransactions={transactions.length > 0}
          onNavigate={handleSelectTab}
          onEditOpening={handleOpenOpeningModal}
          onEditTransaction={handleRequestEdit}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {(activeTab === 'receipt' || activeTab === 'payment' || activeTab === 'expense') && (
        <TransactionView
          type={activeTab}
          language={language}
          defaultDate={selectedDate}
          transactions={transactions}
          editingTx={editingTx}
          onClearEdit={() => setEditingTx(null)}
          onSubmitDraft={handleSubmitDraft}
          onRequestEdit={handleRequestEdit}
          onRequestDelete={(tx) => setDeleteTarget(tx)}
        />
      )}

      {activeTab === 'cashbook' && (
        <CashBookView
          language={language}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          transactions={transactions}
          openingBalances={openingBalances}
          onEditOpening={handleOpenOpeningModal}
          onEditTransaction={handleRequestEdit}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsView
          language={language}
          today={today}
          shopProfile={shopProfile}
          transactions={transactions}
          openingBalances={openingBalances}
          onOpenCashBook={() => handleSelectTab('cashbook')}
          onNotify={notify}
        />
      )}

      {/* Opening Cash Edit Modal */}
      {openingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveOpening}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.openingModalTitle}</h3>
              <p className="mt-1 text-xs text-slate-500">{t.openingModalDesc}</p>
            </div>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {selectedDate} · ₹
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                required
                autoFocus
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 outline-none font-mono font-bold text-lg text-slate-900 tabular-nums"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetOpeningToCarryForward}
                className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                {t.useCarryForward}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpeningModalOpen(false)}
                  className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  {t.saveOpening}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Settings / Backup / Android Source Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        shopProfile={shopProfile}
        onSaveProfile={handleSaveProfile}
        transactions={transactions}
        openingBalances={openingBalances}
        onRestoreBackup={handleRestoreBackup}
        onRequestClearAll={() => setClearConfirmOpen(true)}
        onLoadSampleData={handleLoadSampleData}
        onNotify={notify}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t.confirmDeleteTitle}
        message={t.confirmDeleteMsg}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Duplicate Entry Warning */}
      <ConfirmDialog
        open={!!duplicateDraft}
        title={t.duplicateTitle}
        message={t.duplicateMsg}
        confirmLabel={t.saveAnyway}
        cancelLabel={t.reviewEntry}
        tone="warning"
        onConfirm={() => {
          if (duplicateDraft) commitDraft(duplicateDraft.draft, duplicateDraft.editingId);
          setDuplicateDraft(null);
        }}
        onCancel={() => setDuplicateDraft(null)}
      />

      {/* Clear All Data Confirmation */}
      <ConfirmDialog
        open={clearConfirmOpen}
        title={t.confirmClearTitle}
        message={t.confirmClearMsg}
        confirmLabel={t.clearAllData}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setClearConfirmOpen(false)}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap no-print"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </Layout>
  );
}
