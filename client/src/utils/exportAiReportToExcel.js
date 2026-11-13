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
} from './excelStyles';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function periodLabel(p) {
  if (!p) return '';
  if (p.type === 'monthly') return `${MONTHS[p.month - 1]} ${p.year}`;
  return `Year ${p.year}`;
}

function aiFileName(period) {
  if (!period) return 'ai-activity-report.xlsx';
  if (period.type === 'monthly') return `ai-activity-report-${period.year}-${String(period.month).padStart(2, '0')}.xlsx`;
  return `ai-activity-report-${period.year}.xlsx`;
}

function avgValue(data) {
  if (!data || data.totalActivities === 0) return null;
  if (data.period.type === 'monthly') {
    const isCurrent = data.period.year === new Date().getFullYear() && data.period.month === new Date().getMonth() + 1;
    const days = isCurrent ? new Date().getDate() : (data.timeSeries.length || 1);
    if (!days) return null;
    return (data.totalActivities / days).toFixed(1);
  }
  const isCurrentYear = data.period.year === new Date().getFullYear();
  const monthsElapsed = isCurrentYear ? new Date().getMonth() + 1 : 12;
  if (!monthsElapsed) return null;
  return (data.totalActivities / monthsElapsed).toFixed(1);
}

export function exportAiReportToExcel(data) {
  if (!data) return;
  const wb = XLSX.utils.book_new();
  const subtitle = `AI Activity Report — ${periodLabel(data.period)}`;
  const isYearly = data.period.type === 'yearly';
  const colCount = isYearly ? 8 : 5;
  const lastCol = colCount - 1;

  const avg = avgValue(data);
  const mostActive = (data.byTechnician || []).reduce((best, t) => (!best || t.count > best.count) ? t : best, null);
  const withPast = (data.activities || []).filter((a) => a.pastBirthDate).length;

  const rows = [];
  rows.push([]); rows.push([]); rows.push([]);
  const summaryLabelRow = rows.length;
  rows.push(['Summary']);

  const detailRows = [];
  detailRows.push(['Report type', data.period.type === 'monthly' ? 'Monthly' : 'Yearly (Annual)']);
  detailRows.push(['Period', periodLabel(data.period)]);
  detailRows.push(['Generated', new Date()]);
  detailRows.push(['Total AI activities', data.totalActivities]);
  if (avg !== null) {
    detailRows.push([data.period.type === 'monthly' ? 'Average per day' : 'Average per month', Number(avg)]);
  }
  if (mostActive) {
    detailRows.push(['Most active technician', `${mostActive.technicianId} (${mostActive.count})`]);
  }
  detailRows.push(['Records with previous birth details', withPast]);
  const detailStart = rows.length;
  detailRows.forEach((dr) => rows.push([dr[0], dr[1]]));
  const detailEnd = rows.length - 1;
  rows.push([]);

  const breakdownLabelRow = rows.length;
  const labelRow = new Array(colCount).fill('');
  labelRow[0] = 'By Technician';
  labelRow[3] = 'By PUNGAWA';
  if (isYearly) labelRow[6] = 'By Month';
  rows.push(labelRow);

  const headerRow = rows.length;
  const hdr = new Array(colCount).fill('');
  hdr[0] = 'Technician ID'; hdr[1] = 'Count';
  hdr[3] = 'PUNGAWA Number'; hdr[4] = 'Count';
  if (isYearly) { hdr[6] = 'Month'; hdr[7] = 'Count'; }
  rows.push(hdr);
  const techCounts = (data.byTechnician || []).map((t) => t.count);
  const pungCounts = (data.byPungawa || []).map((p) => p.count);
  const monthCounts = isYearly ? (data.timeSeries || []).map((t) => t.count) : [];

  const dataStart = rows.length;
  const maxData = isYearly
    ? Math.max((data.byTechnician || []).length, (data.byPungawa || []).length, (data.timeSeries || []).length)
    : Math.max((data.byTechnician || []).length, (data.byPungawa || []).length);
  for (let i = 0; i < maxData; i++) {
    const row = new Array(colCount).fill('');
    if (i < (data.byTechnician || []).length) {
      row[0] = data.byTechnician[i].technicianId;
      row[1] = techCounts[i];
    }
    if (i < (data.byPungawa || []).length) {
      row[3] = data.byPungawa[i].pungawaNumber;
      row[4] = pungCounts[i];
    }
    if (isYearly && i < (data.timeSeries || []).length) {
      row[6] = data.timeSeries[i].label;
      row[7] = monthCounts[i];
    }
    rows.push(row);
  }
  const techTotalRow = dataStart + (data.byTechnician || []).length;
  const pungTotalRow = dataStart + (data.byPungawa || []).length;
  const monthTotalRow = isYearly ? dataStart + (data.timeSeries || []).length : null;
  const needed = Math.max(techTotalRow, pungTotalRow, monthTotalRow !== null ? monthTotalRow : 0) + 1;
  while (rows.length < needed) rows.push(new Array(colCount).fill(''));
  rows[techTotalRow][0] = 'Total';
  rows[techTotalRow][1] = data.totalActivities;
  rows[pungTotalRow][3] = 'Total';
  rows[pungTotalRow][4] = data.totalActivities;
  if (isYearly) {
    rows[monthTotalRow][6] = 'Total';
    rows[monthTotalRow][7] = data.totalActivities;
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
    if (sheet[gLabelCell]) sheet[gLabelCell].s = { font: { bold: true, color: { rgb: COLORS.navy } }, alignment: { vertical: 'center' } };
  }
  styleHeaderBlock(sheet, headerRow, 0, 2);
  styleHeaderBlock(sheet, headerRow, 3, 2);
  if (isYearly) styleHeaderBlock(sheet, headerRow, 6, 2);

  const techDataEnd = dataStart + (data.byTechnician || []).length - 1;
  const pungDataEnd = dataStart + (data.byPungawa || []).length - 1;
  styleCellBlock(sheet, dataStart, techDataEnd, 0, 2, [1]);
  styleCellBlock(sheet, dataStart, pungDataEnd, 3, 2, [1]);
  if (isYearly) {
    const monthDataEnd = dataStart + (data.timeSeries || []).length - 1;
    styleCellBlock(sheet, dataStart, monthDataEnd, 6, 2, [1]);
  }
  styleTotalBlock(sheet, techTotalRow, 0, 2);
  styleTotalBlock(sheet, pungTotalRow, 3, 2);
  if (isYearly) styleTotalBlock(sheet, monthTotalRow, 6, 2);

  const widths = isYearly ? [34, 12, 4, 28, 12, 4, 16, 12] : [34, 12, 4, 28, 12];
  setColumnWidths(sheet, widths);
  setPrintSetup(sheet);

  addTitleBlock(sheet, colCount, subtitle);
  const __ra = sheet['!ref'] ? XLSX.utils.decode_range(sheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } };
  __ra.s.r = 0; __ra.s.c = 0;
  sheet['!ref'] = XLSX.utils.encode_range(__ra);
  wb.SheetNames.push('Summary');
  wb.Sheets.Summary = sheet;

  // ===== AI Activities sheet =====
  const regHeader = ['AI Certificate No.', 'Animal ID', 'Farmer ID', 'Officer Name', 'Technician ID', 'PUNGAWA No.', 'AI Date', 'Past Birth Date', 'Past Birth Calf Gender'];
  const regRows = (data.activities || []).map((a) => ([
    a.certificateNumber,
    a.animalId,
    a.farmerId,
    a.officerName,
    a.technicianId,
    a.pungawaNumber,
    new Date(a.aiDate),
    a.pastBirthDate ? new Date(a.pastBirthDate) : null,
    a.pastBirthGender ? (a.pastBirthGender === 'male' ? 'Male' : 'Female') : '',
  ]));
  const regAoa = [[], [], [], regHeader, ...regRows];
  const regSheet = XLSX.utils.aoa_to_sheet(regAoa);

  styleHeaderRow(regSheet, 3, regHeader.length);
  if (regRows.length > 0) {
    styleDataCells(regSheet, 4, 4 + regRows.length - 1, regHeader.length, []);
  }
  setColumnWidths(regSheet, [16, 12, 12, 16, 14, 14, 14, 16, 16]);
  if (regRows.length > 0) {
    const lastRow = 4 + regRows.length;
    regSheet['!freeze'] = { xSplit: 0, ySplit: 4, topLeftCell: 'A5', activePane: 'bottomLeft', state: 'frozen' };
    regSheet['!autofilter'] = { ref: `A4:I${lastRow}` };
  }
  setPrintSetup(regSheet);
  addTitleBlock(regSheet, regHeader.length, subtitle);
  const __rb = regSheet['!ref'] ? XLSX.utils.decode_range(regSheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: regHeader.length - 1 } };
  __rb.s.r = 0; __rb.s.c = 0;
  regSheet['!ref'] = XLSX.utils.encode_range(__rb);
  wb.SheetNames.push('AI Activities');
  wb.Sheets['AI Activities'] = regSheet;

  XLSX.writeFile(wb, aiFileName(data.period));
  return wb;
}