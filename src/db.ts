import { KhataBackup, ShopProfile, Transaction, TransactionType } from './types';
import { getTodayISO, shiftDateISO } from './i18n';

const DB_NAME = 'daily_khata_db';
const DB_VERSION = 1;
const STORE_TRANSACTIONS = 'transactions';
const STORE_META = 'meta';

const LS_FALLBACK_TX = 'daily_khata_transactions_v1';
const LS_FALLBACK_META = 'daily_khata_meta_v1';

export const DEFAULT_SHOP_PROFILE: ShopProfile = {
  shopName: 'Shree Ganesh Electricals',
  shopNameHi: 'श्री गणेश इलेक्ट्रिकल्स',
  ownerName: 'Rajesh Sharma',
  phone: '+91 98765 43210',
  address: 'Main Electrical Market, Station Road',
  gstin: '',
  defaultOpeningCash: 0,
};

interface MetaState {
  shopProfile: ShopProfile;
  openingBalances: Record<string, number>;
  language: 'en' | 'hi';
}

export interface PersistedState {
  transactions: Transaction[];
  shopProfile: ShopProfile;
  openingBalances: Record<string, number>;
  language: 'en' | 'hi';
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
          const store = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'id' });
          store.createIndex('date', 'date', { unique: false });
          store.createIndex('type', 'type', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function loadFromLocalStorage(): PersistedState {
  try {
    const rawTx = localStorage.getItem(LS_FALLBACK_TX);
    const rawMeta = localStorage.getItem(LS_FALLBACK_META);
    const transactions: Transaction[] = rawTx ? JSON.parse(rawTx) : [];
    const meta: Partial<MetaState> = rawMeta ? JSON.parse(rawMeta) : {};
    return {
      transactions: Array.isArray(transactions) ? transactions : [],
      shopProfile: { ...DEFAULT_SHOP_PROFILE, ...(meta.shopProfile || {}) },
      openingBalances: meta.openingBalances || {},
      language: meta.language === 'hi' ? 'hi' : 'en',
    };
  } catch {
    return {
      transactions: [],
      shopProfile: { ...DEFAULT_SHOP_PROFILE },
      openingBalances: {},
      language: 'en',
    };
  }
}

function saveToLocalStorage(state: PersistedState): void {
  try {
    localStorage.setItem(LS_FALLBACK_TX, JSON.stringify(state.transactions));
    localStorage.setItem(
      LS_FALLBACK_META,
      JSON.stringify({
        shopProfile: state.shopProfile,
        openingBalances: state.openingBalances,
        language: state.language,
      })
    );
  } catch {
    // Ignore storage quota failures
  }
}

export async function loadPersistedState(): Promise<PersistedState> {
  const db = await openDatabase();
  if (!db) return loadFromLocalStorage();

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_TRANSACTIONS, STORE_META], 'readonly');
      const txStore = tx.objectStore(STORE_TRANSACTIONS);
      const metaStore = tx.objectStore(STORE_META);

      const allTxReq = txStore.getAll();
      const metaReq = metaStore.get('app_meta');

      tx.oncomplete = () => {
        const transactions = (allTxReq.result as Transaction[]) || [];
        const metaVal = (metaReq.result as { key: string; value: Partial<MetaState> } | undefined)?.value;
        if (transactions.length === 0 && !metaVal) {
          // Check localStorage fallback for migration
          const ls = loadFromLocalStorage();
          if (ls.transactions.length > 0 || Object.keys(ls.openingBalances).length > 0) {
            resolve(ls);
            return;
          }
        }
        resolve({
          transactions,
          shopProfile: { ...DEFAULT_SHOP_PROFILE, ...(metaVal?.shopProfile || {}) },
          openingBalances: metaVal?.openingBalances || {},
          language: metaVal?.language === 'hi' ? 'hi' : 'en',
        });
      };
      tx.onerror = () => resolve(loadFromLocalStorage());
    } catch {
      resolve(loadFromLocalStorage());
    }
  });
}

export async function saveTransaction(record: Transaction): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
      tx.objectStore(STORE_TRANSACTIONS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function removeTransaction(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
      tx.objectStore(STORE_TRANSACTIONS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveAllState(state: PersistedState): Promise<void> {
  saveToLocalStorage(state);
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_TRANSACTIONS, STORE_META], 'readwrite');
      const txStore = tx.objectStore(STORE_TRANSACTIONS);
      txStore.clear();
      for (const item of state.transactions) {
        txStore.put(item);
      }
      tx.objectStore(STORE_META).put({
        key: 'app_meta',
        value: {
          shopProfile: state.shopProfile,
          openingBalances: state.openingBalances,
          language: state.language,
        },
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveMetaOnly(
  shopProfile: ShopProfile,
  openingBalances: Record<string, number>,
  language: 'en' | 'hi',
  allTransactions: Transaction[]
): Promise<void> {
  saveToLocalStorage({ transactions: allTransactions, shopProfile, openingBalances, language });
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({
        key: 'app_meta',
        value: { shopProfile, openingBalances, language },
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function generateVoucherNo(type: TransactionType, existing: Transaction[]): string {
  const prefix = type === 'receipt' ? 'CR' : type === 'payment' ? 'CP' : 'EX';
  let maxNum = 0;
  for (const t of existing) {
    if (t.type === type && t.voucherNo.startsWith(`${prefix}-`)) {
      const n = parseInt(t.voucherNo.slice(3), 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(4, '0')}`;
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function findPossibleDuplicate(
  candidate: Pick<Transaction, 'type' | 'date' | 'partyName' | 'paymentMode' | 'amount'>,
  existing: Transaction[],
  excludeId?: string
): Transaction | undefined {
  const partyNorm = candidate.partyName.trim().toLowerCase();
  return existing.find((t) => {
    if (excludeId && t.id === excludeId) return false;
    return (
      t.type === candidate.type &&
      t.date === candidate.date &&
      t.paymentMode === candidate.paymentMode &&
      Math.abs(t.amount - candidate.amount) < 0.01 &&
      t.partyName.trim().toLowerCase() === partyNorm
    );
  });
}

export function validateBackup(raw: unknown): KhataBackup | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<KhataBackup>;
  if (!Array.isArray(obj.transactions)) return null;
  const cleanTx: Transaction[] = [];
  for (const item of obj.transactions) {
    if (
      item &&
      typeof item.id === 'string' &&
      (item.type === 'receipt' || item.type === 'payment' || item.type === 'expense') &&
      typeof item.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      (item.paymentMode === 'Cash' || item.paymentMode === 'UPI' || item.paymentMode === 'Bank') &&
      typeof item.amount === 'number' &&
      isFinite(item.amount) &&
      item.amount > 0
    ) {
      cleanTx.push({
        id: item.id,
        type: item.type,
        voucherNo: typeof item.voucherNo === 'string' ? item.voucherNo : generateVoucherNo(item.type, cleanTx),
        date: item.date,
        partyName: String(item.partyName || ''),
        category: item.category,
        description: String(item.description || ''),
        paymentMode: item.paymentMode,
        amount: item.amount,
        notes: String(item.notes || ''),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      });
    }
  }
  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    app: 'Daily Khata',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    shopProfile: { ...DEFAULT_SHOP_PROFILE, ...(obj.shopProfile || {}) },
    openingBalances:
      obj.openingBalances && typeof obj.openingBalances === 'object' ? obj.openingBalances : {},
    transactions: cleanTx,
  };
}

export function buildSampleElectricalShopData(): {
  transactions: Transaction[];
  openingBalances: Record<string, number>;
} {
  const today = getTodayISO();
  const yesterday = shiftDateISO(today, -1);
  const twoDaysAgo = shiftDateISO(today, -2);
  const now = Date.now();

  const openingBalances: Record<string, number> = {
    [twoDaysAgo]: 15000,
  };

  const transactions: Transaction[] = [
    {
      id: createId(),
      type: 'receipt',
      voucherNo: 'CR-0001',
      date: twoDaysAgo,
      partyName: 'Verma Electrical Contractors',
      description: 'Havells 2.5 sqmm wire coils (6 boxes)',
      paymentMode: 'Cash',
      amount: 14500,
      notes: 'Bill #1422',
      createdAt: now - 172800000,
      updatedAt: now - 172800000,
    },
    {
      id: createId(),
      type: 'payment',
      voucherNo: 'CP-0001',
      date: twoDaysAgo,
      partyName: 'Polycab Authorized Distributor',
      description: 'Against invoice #PC-889',
      paymentMode: 'Cash',
      amount: 9800,
      notes: 'Part payment',
      createdAt: now - 169200000,
      updatedAt: now - 169200000,
    },
    {
      id: createId(),
      type: 'expense',
      voucherNo: 'EX-0001',
      date: twoDaysAgo,
      partyName: 'Tempo Freight',
      category: 'Loading / Unloading',
      description: 'Unloading 18 cartons LED panels',
      paymentMode: 'Cash',
      amount: 450,
      notes: '',
      createdAt: now - 165600000,
      updatedAt: now - 165600000,
    },
    {
      id: createId(),
      type: 'receipt',
      voucherNo: 'CR-0002',
      date: yesterday,
      partyName: 'Anand Hardware & Lights',
      description: 'Anchor Roma switches & sockets wholesale',
      paymentMode: 'Cash',
      amount: 11200,
      notes: 'Cash counter sale',
      createdAt: now - 86400000,
      updatedAt: now - 86400000,
    },
    {
      id: createId(),
      type: 'receipt',
      voucherNo: 'CR-0003',
      date: yesterday,
      partyName: 'Gupta Builders',
      description: 'Crompton ceiling fans (10 pcs)',
      paymentMode: 'UPI',
      amount: 18500,
      notes: 'GPay ref 441209',
      createdAt: now - 82800000,
      updatedAt: now - 82800000,
    },
    {
      id: createId(),
      type: 'expense',
      voucherNo: 'EX-0002',
      date: yesterday,
      partyName: 'Sharma Tea Stall',
      category: 'Tea / Food',
      description: 'Staff and customer tea & snacks',
      paymentMode: 'Cash',
      amount: 280,
      notes: '',
      createdAt: now - 79200000,
      updatedAt: now - 79200000,
    },
    {
      id: createId(),
      type: 'payment',
      voucherNo: 'CP-0002',
      date: yesterday,
      partyName: 'Syska LED Agency',
      description: 'LED batten & flood light settlement',
      paymentMode: 'Bank',
      amount: 24000,
      notes: 'NEFT #SB90812',
      createdAt: now - 75600000,
      updatedAt: now - 75600000,
    },
    {
      id: createId(),
      type: 'receipt',
      voucherNo: 'CR-0004',
      date: today,
      partyName: 'Suresh Kumar (Retail)',
      description: 'MCB distribution board + 20m copper cable',
      paymentMode: 'Cash',
      amount: 4850,
      notes: 'Counter bill #1435',
      createdAt: now - 7200000,
      updatedAt: now - 7200000,
    },
    {
      id: createId(),
      type: 'receipt',
      voucherNo: 'CR-0005',
      date: today,
      partyName: 'Patel Infra Projects',
      description: 'Armoured cable advance',
      paymentMode: 'UPI',
      amount: 12000,
      notes: 'PhonePe settled',
      createdAt: now - 5400000,
      updatedAt: now - 5400000,
    },
    {
      id: createId(),
      type: 'payment',
      voucherNo: 'CP-0003',
      date: today,
      partyName: 'Bajaj Electricals Depot',
      description: 'Mixer grinder & exhaust fan stock',
      paymentMode: 'Cash',
      amount: 6200,
      notes: 'Voucher signed',
      createdAt: now - 3600000,
      updatedAt: now - 3600000,
    },
    {
      id: createId(),
      type: 'expense',
      voucherNo: 'EX-0003',
      date: today,
      partyName: 'Local Delivery Auto',
      category: 'Transport',
      description: 'Delivery to Sector 14 site',
      paymentMode: 'Cash',
      amount: 350,
      notes: '',
      createdAt: now - 1800000,
      updatedAt: now - 1800000,
    },
  ];

  return { transactions, openingBalances };
}
