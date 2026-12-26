import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { KhataBackup, ReportType, ShopProfile, Transaction } from './types';
import { buildCashBookRows, summarizeRange } from './accounting';
import { REPORT_TYPE_LABELS, formatINR } from './i18n';

function formatRsAscii(amount: number): string {
  const abs = Math.abs(amount);
  const s = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: abs % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);
  return amount < 0 ? `-Rs. ${s}` : `Rs. ${s}`;
}

export interface ExportReportParams {
  reportType: ReportType;
  fromDate: string;
  toDate: string;
  shopProfile: ShopProfile;
  transactions: Transaction[];
  openingBalances: Record<string, number>;
}

export function exportReportPDF(params: ExportReportParams): void {
  const { reportType, fromDate, toDate, shopProfile, transactions, openingBalances } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const title = REPORT_TYPE_LABELS[reportType].en;
  const typeFilter =
    reportType === 'receipt' || reportType === 'payment' || reportType === 'expense'
      ? reportType
      : undefined;

  const summary = summarizeRange(fromDate, toDate, transactions, openingBalances, typeFilter);

  // Header band
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(shopProfile.shopName || 'Daily Khata', 14, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const metaLine = [shopProfile.address, shopProfile.phone, shopProfile.gstin ? `GSTIN: ${shopProfile.gstin}` : '']
    .filter(Boolean)
    .join('  |  ');
  if (metaLine) doc.text(metaLine, 14, 18);

  // Report meta
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 34);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Period: ${fromDate}${fromDate !== toDate ? ` to ${toDate}` : ''}   |   Generated: ${new Date().toLocaleDateString('en-IN')}`,
    14,
    40
  );

  // Summary box table
  autoTable(doc, {
    startY: 45,
    head: [['Opening Cash', 'Total Cash Receipt', 'Total Cash Payment', 'Total Expenses', 'Closing Cash']],
    body: [
      [
        formatRsAscii(summary.openingBalance),
        formatRsAscii(summary.cashReceipt),
        formatRsAscii(summary.cashPayment),
        formatRsAscii(summary.cashExpense),
        formatRsAscii(summary.closingBalance),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 9.5, fontStyle: 'bold', textColor: [15, 23, 42], halign: 'right' },
    styles: { cellPadding: 3 },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 62;

  if (reportType === 'cashbook') {
    const book = buildCashBookRows(fromDate, toDate, transactions, openingBalances, false);
    autoTable(doc, {
      startY: afterSummaryY + 6,
      head: [['Date', 'Voucher', 'Party & Particulars', 'Credit (In)', 'Debit (Out)', 'Balance']],
      body: [
        ['', 'OPN', 'Opening Cash Balance', '', '', formatRsAscii(book.openingCash)],
        ...book.rows.map((r) => [
          r.date,
          r.voucherNo,
          `${r.partyName} - ${r.particulars}`,
          r.credit > 0 ? formatRsAscii(r.credit) : '',
          r.debit > 0 ? formatRsAscii(r.debit) : '',
          formatRsAscii(r.runningBalance),
        ]),
      ],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        3: { halign: 'right', textColor: [21, 128, 61] },
        4: { halign: 'right', textColor: [185, 28, 28] },
        5: { halign: 'right', fontStyle: 'bold' },
      },
      styles: { cellPadding: 2.5 },
    });
  } else {
    autoTable(doc, {
      startY: afterSummaryY + 6,
      head: [['Date', 'Voucher', 'Type', 'Party / Category', 'Particulars', 'Mode', 'Amount']],
      body: summary.items.map((t) => [
        t.date,
        t.voucherNo,
        t.type === 'receipt' ? 'Receipt' : t.type === 'payment' ? 'Payment' : 'Expense',
        t.category ? `${t.category}${t.partyName && t.partyName !== t.category ? ` (${t.partyName})` : ''}` : t.partyName,
        t.description || '-',
        t.paymentMode,
        `${t.type === 'receipt' ? '+' : '-'}${formatRsAscii(t.amount)}`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 7.8 },
      columnStyles: {
        6: { halign: 'right', fontStyle: 'bold' },
      },
      styles: { cellPadding: 2.3 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 6) {
          const val = String(data.cell.raw || '');
          data.cell.styles.textColor = val.startsWith('+') ? [21, 128, 61] : [185, 28, 28];
        }
      },
    });
  }

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `All-Mode Totals: Receipts ${formatRsAscii(summary.totalReceipt)} | Payments ${formatRsAscii(summary.totalPayment)} | Expenses ${formatRsAscii(summary.totalExpense)} | UPI ${formatRsAscii(summary.upiTotal)} | Bank ${formatRsAscii(summary.bankTotal)}`,
    14,
    Math.min(finalY + 9, 280)
  );

  doc.setTextColor(71, 85, 105);
  doc.text('Authorized Signatory', 162, Math.min(finalY + 24, 286));

  doc.save(`DailyKhata_${reportType}_${fromDate}_to_${toDate}.pdf`);
}

export function exportReportExcel(params: ExportReportParams): void {
  const { reportType, fromDate, toDate, shopProfile, transactions, openingBalances } = params;
  const typeFilter =
    reportType === 'receipt' || reportType === 'payment' || reportType === 'expense'
      ? reportType
      : undefined;
  const summary = summarizeRange(fromDate, toDate, transactions, openingBalances, typeFilter);

  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['Shop Name', shopProfile.shopName],
    ['Hindi Name', shopProfile.shopNameHi],
    ['Report', REPORT_TYPE_LABELS[reportType].en],
    ['From Date', fromDate],
    ['To Date', toDate],
    ['', ''],
    ['Opening Cash Balance (INR)', summary.openingBalance],
    ['Total Cash Receipt (INR)', summary.cashReceipt],
    ['Total Cash Payment (INR)', summary.cashPayment],
    ['Total Cash Expenses (INR)', summary.cashExpense],
    ['Closing Cash Balance (INR)', summary.closingBalance],
    ['', ''],
    ['All Modes Receipt Total (INR)', summary.totalReceipt],
    ['All Modes Payment Total (INR)', summary.totalPayment],
    ['All Modes Expense Total (INR)', summary.totalExpense],
    ['UPI Total (INR)', summary.upiTotal],
    ['Bank Total (INR)', summary.bankTotal],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 30 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  const txData = summary.items.map((t) => ({
    Date: t.date,
    'Voucher No': t.voucherNo,
    Type: t.type,
    Category: t.category || '',
    'Party / Name': t.partyName,
    Description: t.description,
    'Payment Mode': t.paymentMode,
    'Amount (INR)': t.amount,
    Notes: t.notes,
  }));
  const wsTx = XLSX.utils.json_to_sheet(txData);
  wsTx['!cols'] = [
    { wch: 12 },
    { wch: 11 },
    { wch: 10 },
    { wch: 20 },
    { wch: 26 },
    { wch: 30 },
    { wch: 12 },
    { wch: 14 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  if (reportType === 'cashbook') {
    const book = buildCashBookRows(fromDate, toDate, transactions, openingBalances, false);
    const cbData = [
      { Date: fromDate, Voucher: 'OPN', Particulars: 'Opening Cash', Credit: 0, Debit: 0, Balance: book.openingCash },
      ...book.rows.map((r) => ({
        Date: r.date,
        Voucher: r.voucherNo,
        Particulars: `${r.partyName} - ${r.particulars}`,
        Credit: r.credit,
        Debit: r.debit,
        Balance: r.runningBalance,
      })),
    ];
    const wsCb = XLSX.utils.json_to_sheet(cbData);
    wsCb['!cols'] = [{ wch: 12 }, { wch: 11 }, { wch: 42 }, { wch: 13 }, { wch: 13 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsCb, 'Cash Book');
  }

  XLSX.writeFile(wb, `DailyKhata_${reportType}_${fromDate}_to_${toDate}.xlsx`);
}

export function exportFullExcelBackup(
  shopProfile: ShopProfile,
  transactions: Transaction[],
  openingBalances: Record<string, number>
): void {
  const wb = XLSX.utils.book_new();
  const wsTx = XLSX.utils.json_to_sheet(
    transactions.map((t) => ({
      ID: t.id,
      Date: t.date,
      VoucherNo: t.voucherNo,
      Type: t.type,
      Category: t.category || '',
      PartyName: t.partyName,
      Description: t.description,
      PaymentMode: t.paymentMode,
      Amount: t.amount,
      Notes: t.notes,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsTx, 'All Transactions');

  const wsOpening = XLSX.utils.json_to_sheet(
    Object.entries(openingBalances).map(([date, amount]) => ({ Date: date, OpeningCash: amount }))
  );
  XLSX.utils.book_append_sheet(wb, wsOpening, 'Opening Balances');

  const wsProfile = XLSX.utils.aoa_to_sheet([
    ['Shop Name', shopProfile.shopName],
    ['Hindi Name', shopProfile.shopNameHi],
    ['Owner', shopProfile.ownerName],
    ['Phone', shopProfile.phone],
    ['Address', shopProfile.address],
    ['GSTIN', shopProfile.gstin],
  ]);
  XLSX.utils.book_append_sheet(wb, wsProfile, 'Shop Profile');

  XLSX.writeFile(wb, `DailyKhata_FullBackup_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportJsonBackup(
  shopProfile: ShopProfile,
  transactions: Transaction[],
  openingBalances: Record<string, number>
): void {
  const payload: KhataBackup = {
    version: 1,
    app: 'Daily Khata',
    exportedAt: new Date().toISOString(),
    shopProfile,
    openingBalances,
    transactions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `DailyKhata_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildShareText(params: ExportReportParams): string {
  const { reportType, fromDate, toDate, shopProfile, transactions, openingBalances } = params;
  const typeFilter =
    reportType === 'receipt' || reportType === 'payment' || reportType === 'expense'
      ? reportType
      : undefined;
  const s = summarizeRange(fromDate, toDate, transactions, openingBalances, typeFilter);

  return [
    `${shopProfile.shopName} — ${REPORT_TYPE_LABELS[reportType].en}`,
    `Period: ${fromDate}${fromDate !== toDate ? ` to ${toDate}` : ''}`,
    `------------------------`,
    `Opening Cash: ${formatINR(s.openingBalance)}`,
    `Cash Receipt: ${formatINR(s.cashReceipt)}`,
    `Cash Payment: ${formatINR(s.cashPayment)}`,
    `Cash Expenses: ${formatINR(s.cashExpense)}`,
    `Closing Cash: ${formatINR(s.closingBalance)}`,
    `------------------------`,
    `All Modes Total: Receipt ${formatINR(s.totalReceipt)} | Payment ${formatINR(s.totalPayment)} | Expense ${formatINR(s.totalExpense)}`,
    `Entries: ${s.items.length}`,
  ].join('\n');
}
