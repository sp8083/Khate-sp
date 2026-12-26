import { CashBookRow, DaySummary, Transaction } from './types';

function sortByDateAndCreated(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt - b.createdAt;
  });
}

/**
 * Returns the opening cash for a given date:
 * - If manually set in `openingBalances[date]`, use that value.
 * - Otherwise carry forward the previous day's closing cash!
 *   (Strictly computed from Cash-mode entries only; UPI & Bank do not affect cash balance.)
 */
export function computeOpeningCashForDate(
  targetDate: string,
  transactions: Transaction[],
  openingBalances: Record<string, number>
): { amount: number; isManual: boolean } {
  if (Object.prototype.hasOwnProperty.call(openingBalances, targetDate)) {
    return { amount: openingBalances[targetDate], isManual: true };
  }

  // Find the latest manual override strictly before targetDate
  const priorOverrideDates = Object.keys(openingBalances)
    .filter((d) => d < targetDate)
    .sort();
  const baseDate = priorOverrideDates.length > 0 ? priorOverrideDates[priorOverrideDates.length - 1] : null;
  let running = baseDate ? openingBalances[baseDate] : 0;

  for (const t of transactions) {
    if (t.paymentMode !== 'Cash') continue;
    if (t.date >= targetDate) continue;
    if (baseDate && t.date < baseDate) continue;

    if (t.type === 'receipt') running += t.amount;
    else running -= t.amount;
  }

  return { amount: running, isManual: false };
}

export function computeDaySummary(
  date: string,
  transactions: Transaction[],
  openingBalances: Record<string, number>
): DaySummary {
  const { amount: openingCash, isManual } = computeOpeningCashForDate(
    date,
    transactions,
    openingBalances
  );

  let cashReceipt = 0;
  let cashPayment = 0;
  let cashExpense = 0;
  let upiReceipt = 0;
  let upiPayment = 0;
  let upiExpense = 0;
  let bankReceipt = 0;
  let bankPayment = 0;
  let bankExpense = 0;

  for (const t of transactions) {
    if (t.date !== date) continue;
    if (t.type === 'receipt') {
      if (t.paymentMode === 'Cash') cashReceipt += t.amount;
      else if (t.paymentMode === 'UPI') upiReceipt += t.amount;
      else bankReceipt += t.amount;
    } else if (t.type === 'payment') {
      if (t.paymentMode === 'Cash') cashPayment += t.amount;
      else if (t.paymentMode === 'UPI') upiPayment += t.amount;
      else bankPayment += t.amount;
    } else {
      if (t.paymentMode === 'Cash') cashExpense += t.amount;
      else if (t.paymentMode === 'UPI') upiExpense += t.amount;
      else bankExpense += t.amount;
    }
  }

  const closingCash = openingCash + cashReceipt - cashPayment - cashExpense;

  return {
    date,
    openingCash,
    isManualOpening: isManual,
    cashReceipt,
    cashPayment,
    cashExpense,
    closingCash,
    upiReceipt,
    upiPayment,
    upiExpense,
    bankReceipt,
    bankPayment,
    bankExpense,
    totalReceipt: cashReceipt + upiReceipt + bankReceipt,
    totalPayment: cashPayment + upiPayment + bankPayment,
    totalExpense: cashExpense + upiExpense + bankExpense,
  };
}

export function computeMonthTotals(yearMonth: string, transactions: Transaction[]) {
  let totalReceipt = 0;
  let totalPayment = 0;
  let totalExpense = 0;
  let cashReceipt = 0;
  let cashPayment = 0;
  let cashExpense = 0;

  for (const t of transactions) {
    if (!t.date.startsWith(yearMonth)) continue;
    if (t.type === 'receipt') {
      totalReceipt += t.amount;
      if (t.paymentMode === 'Cash') cashReceipt += t.amount;
    } else if (t.type === 'payment') {
      totalPayment += t.amount;
      if (t.paymentMode === 'Cash') cashPayment += t.amount;
    } else {
      totalExpense += t.amount;
      if (t.paymentMode === 'Cash') cashExpense += t.amount;
    }
  }

  return {
    totalReceipt,
    totalPayment,
    totalExpense,
    cashReceipt,
    cashPayment,
    cashExpense,
  };
}

export function buildCashBookRows(
  fromDate: string,
  toDate: string,
  transactions: Transaction[],
  openingBalances: Record<string, number>,
  includeNonCashMemo = false
): { openingCash: number; closingCash: number; rows: CashBookRow[]; totalDebit: number; totalCredit: number } {
  const { amount: openingCash } = computeOpeningCashForDate(fromDate, transactions, openingBalances);
  const filtered = sortByDateAndCreated(
    transactions.filter((t) => t.date >= fromDate && t.date <= toDate)
  );

  let running = openingCash;
  let totalDebit = 0;
  let totalCredit = 0;
  const rows: CashBookRow[] = [];

  for (const t of filtered) {
    const affectsCash = t.paymentMode === 'Cash';
    if (!affectsCash && !includeNonCashMemo) continue;

    // Respect manual opening cash reset if crossing into a subsequent day that has an override
    const debit = t.type === 'receipt' ? 0 : t.amount;
    const credit = t.type === 'receipt' ? t.amount : 0;

    if (affectsCash) {
      running = running + credit - debit;
      totalDebit += debit;
      totalCredit += credit;
    }

    const particularsParts: string[] = [];
    if (t.category) particularsParts.push(t.category);
    if (t.description) particularsParts.push(t.description);
    if (particularsParts.length === 0) {
      particularsParts.push(
        t.type === 'receipt' ? 'Cash Receipt' : t.type === 'payment' ? 'Payment' : 'Expense'
      );
    }

    rows.push({
      id: t.id,
      date: t.date,
      voucherNo: t.voucherNo,
      type: t.type,
      partyName: t.partyName,
      particulars: particularsParts.join(' — '),
      paymentMode: t.paymentMode,
      debit,
      credit,
      runningBalance: running,
      affectsCash,
    });
  }

  return {
    openingCash,
    closingCash: running,
    rows,
    totalDebit,
    totalCredit,
  };
}

export function summarizeRange(
  fromDate: string,
  toDate: string,
  transactions: Transaction[],
  openingBalances: Record<string, number>,
  typeFilter?: 'receipt' | 'payment' | 'expense'
) {
  const { amount: openingBalance } = computeOpeningCashForDate(
    fromDate,
    transactions,
    openingBalances
  );

  const items = sortByDateAndCreated(
    transactions.filter((t) => {
      if (t.date < fromDate || t.date > toDate) return false;
      if (typeFilter && t.type !== typeFilter) return false;
      return true;
    })
  );

  let cashReceipt = 0;
  let cashPayment = 0;
  let cashExpense = 0;
  let upiTotal = 0;
  let bankTotal = 0;
  let totalReceipt = 0;
  let totalPayment = 0;
  let totalExpense = 0;

  for (const t of items) {
    if (t.type === 'receipt') {
      totalReceipt += t.amount;
      if (t.paymentMode === 'Cash') cashReceipt += t.amount;
    } else if (t.type === 'payment') {
      totalPayment += t.amount;
      if (t.paymentMode === 'Cash') cashPayment += t.amount;
    } else {
      totalExpense += t.amount;
      if (t.paymentMode === 'Cash') cashExpense += t.amount;
    }
    if (t.paymentMode === 'UPI') upiTotal += t.amount;
    if (t.paymentMode === 'Bank') bankTotal += t.amount;
  }

  // Closing balance strictly reflects Cash flow over the period
  const periodCashAll = transactions.filter(
    (t) => t.date >= fromDate && t.date <= toDate && t.paymentMode === 'Cash'
  );
  let periodCashIn = 0;
  let periodCashOut = 0;
  for (const t of periodCashAll) {
    if (t.type === 'receipt') periodCashIn += t.amount;
    else periodCashOut += t.amount;
  }
  const closingBalance = openingBalance + periodCashIn - periodCashOut;

  return {
    items,
    openingBalance,
    closingBalance,
    cashReceipt,
    cashPayment,
    cashExpense,
    totalReceipt,
    totalPayment,
    totalExpense,
    upiTotal,
    bankTotal,
  };
}
