import XLSX from 'xlsx-js-style';
import {
  addTitleBlock,
  styleHeaderRow,
  styleHeaderBlock,
  styleCellBlock,
  styleTotalBlock,
  styleDataCells,
  styleSectionLabel,
  setColumnWidths,
  setPrintSetup,
  COLORS,
} from './excelStyles.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(p) {
  if (!p) return '';
  if (p.type === 'monthly') return `${MONTHS[p.month - 1]} ${p.year}`;
  return `Year ${p.year}`;
}

function userFileName(period) {
  if (!period) return 'user-registration-report.xlsx';
  if (period.type === 'monthly') return `user-registration-report-${period.year}-${String(period.month).padStart(2, '0')}.xlsx`;
  return `user-registration-report-${period.year}.xlsx`;
}

function avgValue(data) {
  if (!data || data.totalUsers === 0) return null;
  const now = new Date();
  if (data.period.type === 'monthly') {
    const isCurrent = data.period.year === now.getFullYear() && data.period.month === now.getMonth() + 1;
    const days = isCurrent ? now.getDate() : (data.timeSeries.length || 1);
    if (!days) return null;
    return (data.totalUsers / days).toFixed(1);
  }
  const isCurrentYear = data.period.year === now.getFullYear();
  const monthsElapsed = isCurrentYear ? now.getMonth() + 1 : 12;
  if (!monthsElapsed) return null;
  return (data.totalUsers / monthsElapsed).toFixed(1);
}

export function exportUserReportToExcel(data) {
  if (!data) return;
  const wb = XLSX.utils.book_new();
  const subtitle = `User Registration Report — ${periodLabel(data.period)}`;
  const isYearly = data.period.type === 'yearly';
  const colCount = 5;
  const lastCol = colCount - 1;

  const avg = avgValue(data);
  const techCount = (data.byRole || []).find((r) => r.role === 'Technician')?.count ?? 0;
  const adminCount = (data.byRole || []).find((r) => r.role === 'Admin')?.count ?? 0;

  const rows = [];
  rows.push([]); rows.push([]); rows.push([]);
  const summaryLabelRow = rows.length;
  rows.push(['Summary']);

  const detailRows = [];
  detailRows.push(['Report type', data.period.type === 'monthly' ? 'Monthly' : 'Yearly (Annual)']);
  detailRows.push(['Period', periodLabel(data.period)]);
  detailRows.push(['Generated', new Date()]);
  detailRows.push(['Total users registered', data.totalUsers]);
  if (avg !== null) {
    detailRows.push([data.period.type === 'monthly' ? 'Average per day' : 'Average per month', Number(avg)]);
  }
  detailRows.push(['Technician accounts', techCount]);
  detailRows.push(['Admin accounts', adminCount]);
  const detailStart = rows.length;
  detailRows.forEach((dr) => rows.push([dr[0], dr[1]]));
  const detailEnd = rows.length - 1;
  rows.push([]);

  const breakdownLabelRow = rows.length;
  const labelRow = new Array(colCount).fill('');
  labelRow[0] = 'By Role';
  if (isYearly) labelRow[3] = 'By Month';
  rows.push(labelRow);

  const headerRow = rows.length;
  const hdr = new Array(colCount).fill('');
  hdr[0] = 'Role'; hdr[1] = 'Count';
  if (isYearly) { hdr[3] = 'Month'; hdr[4] = 'Count'; }
  rows.push(hdr);

  const dataStart = rows.length;
  const roleCount = (data.byRole || []).length || 2;
  const monthCount = isYearly ? (data.timeSeries || []).length : 0;
  const maxData = isYearly ? Math.max(roleCount, monthCount) : roleCount;
  for (let i = 0; i < maxData; i++) {
    const row = new Array(colCount).fill('');
    if (i < (data.byRole || []).length) {
      row[0] = data.byRole[i].role;
      row[1] = data.byRole[i].count;
    }
    if (isYearly && i < (data.timeSeries || []).length) {
      row[3] = data.timeSeries[i].label;
      row[4] = data.timeSeries[i].count;
    }
    rows.push(row);
  }
  const roleTotalRow = dataStart + roleCount;
  const monthTotalRow = isYearly ? dataStart + monthCount : null;
  const needed = Math.max(roleTotalRow, monthTotalRow !== null ? monthTotalRow : 0) + 1;
  while (rows.length < needed) rows.push(new Array(colCount).fill(''));
  rows[roleTotalRow][0] = 'Total';
  rows[roleTotalRow][1] = data.totalUsers;
  if (isYearly && monthTotalRow !== null) {
    rows[monthTotalRow][3] = 'Total';
    rows[monthTotalRow][4] = data.totalUsers;
  }

  const sheet = XLSX.utils.aoa_to_sheet(rows);

  if (!sheet['!merges']) sheet['!merges'] = [];
  for (let i = 0; i < detailRows.length; i++) {
    const r = detailStart + i;
    sheet['!merges'].push({ s: { r, c: 1 }, e: { r, c: lastCol } });
  }
  styleSectionLabel(sheet, summaryLabelRow, 1);
  styleDataCells(sheet, detailStart, detailEnd, colCount, []);
  const dLabelCell = XLSX.utils.encode_cell({ r: breakdownLabelRow, c: 3 });
  if (sheet[dLabelCell]) sheet[dLabelCell].s = { font: { bold: true, color: { rgb: COLORS.navy } }, alignment: { vertical: 'center' } };
  if (isYearly) {
    const gLabelCell = XLSX.utils.encode_cell({ r: breakdownLabelRow, c: 6 });
    // no-op placeholder for alignment
  }
  styleHeaderBlock(sheet, headerRow, 0, 2);
  if (isYearly) styleHeaderBlock(sheet, headerRow, 3, 2);

  const roleDataEnd = dataStart + roleCount - 1;
  styleCellBlock(sheet, dataStart, roleDataEnd, 0, 2, [1]);
  if (isYearly) {
    const monthDataEnd = dataStart + monthCount - 1;
    styleCellBlock(sheet, dataStart, monthDataEnd, 3, 2, [1]);
  }
  styleTotalBlock(sheet, roleTotalRow, 0, 2);
  if (isYearly && monthTotalRow !== null) styleTotalBlock(sheet, monthTotalRow, 3, 2);

  const widths = [34, 12, 4, 28, 12];
  setColumnWidths(sheet, widths);
  setPrintSetup(sheet);

  addTitleBlock(sheet, colCount, subtitle);
  const __ra = sheet['!ref'] ? XLSX.utils.decode_range(sheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } };
  __ra.s.r = 0; __ra.s.c = 0;
  sheet['!ref'] = XLSX.utils.encode_range(__ra);
  wb.SheetNames.push('Summary');
  wb.Sheets.Summary = sheet;

  // ===== Users sheet =====
  // (appended below)
  const regHeader = ['Name', 'Username', 'Employee / NIC No.', 'Contact No.', 'Email', 'Role', 'Date Registered'];
  const regRows = (data.users || []).map((u) => ([
    u.name,
    u.username,
    u.nicNumber,
    u.contactNumber,
    u.email ? u.email : null,
    u.role,
    new Date(u.createdAt),
  ]));
  const regAoa = [[], [], [], regHeader, ...regRows];
  const regSheet = XLSX.utils.aoa_to_sheet(regAoa);

  styleHeaderRow(regSheet, 3, regHeader.length);
  if (regRows.length > 0) {
    styleDataCells(regSheet, 4, 4 + regRows.length - 1, regHeader.length, []);
  }
  setColumnWidths(regSheet, [22, 16, 16, 14, 24, 12, 16]);
  if (regRows.length > 0) {
    const lastRow = 4 + regRows.length;
    regSheet['!freeze'] = { xSplit: 0, ySplit: 4, topLeftCell: 'A5', activePane: 'bottomLeft', state: 'frozen' };
    regSheet['!autofilter'] = { ref: `A4:G${lastRow}` };
  }
  setPrintSetup(regSheet);
  addTitleBlock(regSheet, regHeader.length, subtitle);
  const __rb = regSheet['!ref'] ? XLSX.utils.decode_range(regSheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: regHeader.length - 1 } };
  __rb.s.r = 0; __rb.s.c = 0;
  regSheet['!ref'] = XLSX.utils.encode_range(__rb);
  wb.SheetNames.push('Users');
  wb.Sheets.Users = regSheet;

  XLSX.writeFile(wb, userFileName(data.period));
  return wb;
}

