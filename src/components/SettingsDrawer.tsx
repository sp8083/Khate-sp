import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Share2,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { KhataBackup, Language, ShopProfile, Transaction } from '../types';
import { getLabels } from '../i18n';
import { exportFullExcelBackup, exportJsonBackup } from '../exporters';
import { validateBackup } from '../db';
import { downloadAndroidSourceZip } from '../androidProject';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  shopProfile: ShopProfile;
  onSaveProfile: (profile: ShopProfile) => void;
  transactions: Transaction[];
  openingBalances: Record<string, number>;
  onRestoreBackup: (backup: KhataBackup) => void;
  onRequestClearAll: () => void;
  onLoadSampleData: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  language,
  onToggleLanguage,
  shopProfile,
  onSaveProfile,
  transactions,
  openingBalances,
  onRestoreBackup,
  onRequestClearAll,
  onLoadSampleData,
  onNotify,
}) => {
  const t = getLabels(language);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [draft, setDraft] = useState<ShopProfile>(shopProfile);
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    setDraft(shopProfile);
  }, [shopProfile, open]);

  if (!open) return null;

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({ ...draft, shopName: draft.shopName.trim() || 'Daily Khata' });
    onNotify(t.savedToast);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateBackup(parsed);
        if (!validated) {
          onNotify(language === 'hi' ? 'अमान्य बैकअप फ़ाइल।' : 'Invalid JSON backup file.');
          return;
        }
        onRestoreBackup(validated);
        onNotify(t.restoredToast);
      } catch {
        onNotify(language === 'hi' ? 'बैकअप फ़ाइल पढ़ने में त्रुटि।' : 'Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadAndroid = async () => {
    setDownloadingZip(true);
    try {
      await downloadAndroidSourceZip();
      onNotify(
        language === 'hi'
          ? 'Android Studio प्रोजेक्ट ZIP डाउनलोड हो गया।'
          : 'Android Studio project ZIP downloaded.'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const inputBase =
    'w-full min-h-[42px] px-3 rounded-xl border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-900';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 truncate">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 flex-1">
          {/* Install PWA */}
          {!isInstalled && (isInstallable || isIOS) && (
            <section className="rounded-2xl bg-blue-50 border border-blue-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{t.installApp}</span>
              </div>
              {isInstallable ? (
                <button
                  type="button"
                  onClick={install}
                  className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  {t.installApp}
                </button>
              ) : (
                <p className="text-xs text-blue-900 leading-relaxed">
                  {language === 'hi'
                    ? 'Safari में Share बटन दबाएं और "Add to Home Screen" चुनें।'
                    : 'Tap the Share button in Safari and choose "Add to Home Screen".'}
                </p>
              )}
            </section>
          )}

          {/* Language */}
          <section>
            <div className="text-xs font-semibold text-slate-500 mb-2">{t.languageLabel}</div>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                  language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('hi')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                  language === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                हिंदी
              </button>
            </div>
          </section>

          {/* Shop Profile */}
          <form onSubmit={handleProfileSave} className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{t.shopProfile}</h3>
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">{t.shopNameLabel}</span>
              <input
                type="text"
                value={draft.shopName}
                onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                className={inputBase}
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">{t.shopNameHiLabel}</span>
              <input
                type="text"
                value={draft.shopNameHi}
                onChange={(e) => setDraft({ ...draft, shopNameHi: e.target.value })}
                className={inputBase}
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">{t.ownerNameLabel}</span>
                <input
                  type="text"
                  value={draft.ownerName}
                  onChange={(e) => setDraft({ ...draft, ownerName: e.target.value })}
                  className={inputBase}
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">{t.phoneLabel}</span>
                <input
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className={inputBase}
                />
              </label>
            </div>
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">{t.addressLabel}</span>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className={inputBase}
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">{t.gstinLabel}</span>
              <input
                type="text"
                value={draft.gstin}
                onChange={(e) => setDraft({ ...draft, gstin: e.target.value })}
                placeholder="27ABCDE1234F1Z5"
                className={`${inputBase} font-mono`}
              />
            </label>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              {t.saveProfile}
            </button>
          </form>

          {/* Backup & Restore */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{t.backupRestore}</h3>
            <button
              type="button"
              onClick={() => exportJsonBackup(shopProfile, transactions, openingBalances)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium flex items-center gap-2.5"
            >
              <FileJson className="w-4 h-4 text-blue-700 shrink-0" />
              {t.exportJsonBackup}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium flex items-center gap-2.5"
            >
              <Upload className="w-4 h-4 text-blue-700 shrink-0" />
              {t.restoreJsonBackup}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => exportFullExcelBackup(shopProfile, transactions, openingBalances)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium flex items-center gap-2.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
              {t.exportFullExcel}
            </button>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onLoadSampleData}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                {t.loadSampleData}
              </button>
              <button
                type="button"
                onClick={onRequestClearAll}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.clearAllData}
              </button>
            </div>
          </section>

          {/* Android Studio Kotlin/Compose/Room Project Download */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{t.androidSectionTitle}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t.androidSectionDesc}</p>
            <button
              type="button"
              onClick={handleDownloadAndroid}
              disabled={downloadingZip}
              className="w-full min-h-[46px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              {t.downloadAndroidZip}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `${shopProfile.shopName} – Daily Khata App\nOpen in Chrome on Android and tap Install App to use offline:\n${typeof window !== 'undefined' ? window.location.origin : ''}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              {language === 'hi' ? 'व्हाट्सएप पर ऐप शेयर करें' : 'Share App Link on WhatsApp'}
            </a>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">{t.buildInstructionsTitle}</div>
              <div>1. Cloud APK (no PC): upload ZIP to GitHub &amp; run Actions → Build Android APK.</div>
              <div>2. Or open in Android Studio (JDK 17) → Build APK(s).</div>
              <div className="font-mono text-[11px] text-slate-700">
                app/build/outputs/apk/debug/app-debug.apk
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
