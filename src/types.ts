export type Language = 'en' | 'hi';

export type TransactionType = 'receipt' | 'payment' | 'expense';

export type PaymentMode = 'Cash' | 'UPI' | 'Bank';

export type ExpenseCategory =
  | 'Shop Rent'
  | 'Electricity Bill'
  | 'Salary'
  | 'Tea / Food'
  | 'Transport'
  | 'Petrol / Diesel'
  | 'Loading / Unloading'
  | 'Office Expenses'
  | 'Other Expenses';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Shop Rent',
  'Electricity Bill',
  'Salary',
  'Tea / Food',
  'Transport',
  'Petrol / Diesel',
  'Loading / Unloading',
  'Office Expenses',
  'Other Expenses',
];

export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank'];

export type AppTab = 'home' | 'receipt' | 'payment' | 'expense' | 'reports' | 'cashbook';

export type ReportType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'range'
  | 'receipt'
  | 'payment'
  | 'expense'
  | 'cashbook';

export interface Transaction {
  id: string;
  type: TransactionType;
  voucherNo: string; // e.g. CR-0001, CP-0001, EX-0001
  date: string; // YYYY-MM-DD
  partyName: string; // Customer Name (receipt), Paid To (payment), or Expense Title/Vendor (expense)
  category?: ExpenseCategory;
  description: string;
  paymentMode: PaymentMode;
  amount: number;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface ShopProfile {
  shopName: string;
  shopNameHi: string;
  ownerName: string;
  phone: string;
  address: string;
  gstin: string;
  defaultOpeningCash: number;
}

export interface KhataBackup {
  version: number;
  app: string;
  exportedAt: string;
  shopProfile: ShopProfile;
  openingBalances: Record<string, number>; // manual overrides keyed by YYYY-MM-DD
  transactions: Transaction[];
}

export interface DaySummary {
  date: string;
  openingCash: number;
  isManualOpening: boolean;
  cashReceipt: number;
  cashPayment: number;
  cashExpense: number;
  closingCash: number;
  upiReceipt: number;
  upiPayment: number;
  upiExpense: number;
  bankReceipt: number;
  bankPayment: number;
  bankExpense: number;
  totalReceipt: number;
  totalPayment: number;
  totalExpense: number;
}

export interface CashBookRow {
  id: string;
  date: string;
  voucherNo: string;
  type: TransactionType;
  partyName: string;
  particulars: string;
  paymentMode: PaymentMode;
  debit: number; // Cash Out (Payment/Expense)
  credit: number; // Cash In (Receipt)
  runningBalance: number;
  affectsCash: boolean;
}
