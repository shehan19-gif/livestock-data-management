import XLSX from 'xlsx-js-style';
import { CATEGORY_LABELS, BREED_LABELS, GENDER_LABELS, CATEGORY_ORDER, BREED_ORDER } from './animalLabels';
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

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function periodLabel(p) {
  if (!p) return '';
  if (p.type === 'monthly') return `${MONTHS[p.month - 1]} ${p.year}`;
  return `Year ${p.year}`;
}

function animalFileName(period) {
  if (!period) return 'animal-registration-report.xlsx';
  if (period.type === 'monthly') return `animal-registration-report-${period.year}-${String(period.month).padStart(2, '0')}.xlsx`;
  return `animal-registration-report-${period.year}.xlsx`;
}

function mostCommonCategory(data) {
  if (!data || !data.byCategory || data.byCategory.length === 0) return null;
  if (data.byCategory.every((c) => c.count === 0)) return null;
  let best = data.byCategory[0];
  for (let i = 1; i < data.byCategory.length; i++) {
    if (data.byCategory[i].count > best.count) best = data.byCategory[i];
  }
  return best;
}

function avgValue(data) {
  if (!data || data.totalAnimals === 0) return null;
  if (data.period.type === 'monthly') {
    const days = data.timeSeries.length || 1;
    return (data.totalAnimals / days).toFixed(1);
  }
  return (data.totalAnimals / 12).toFixed(1);
}

export function exportAnimalReportToExcel(data) {
  if (!data) return;
  const wb = XLSX.utils.book_new();
  const subtitle = `Animal Registration Report — ${periodLabel(data.period)}`;
  const isYearly = data.period.type === 'yearly';
  const colCount = isYearly ? 8 : 5;
  const lastCol = colCount - 1;

  const avg = avgValue(data);
  const mc = mostCommonCategory(data);
  const female = (data.byGender || []).find((g) => g.gender === 'female');
  const male = (data.byGender || []).find((g) => g.gender === 'male');

  const catCounts = CATEGORY_ORDER.map((c) => (data.byCategory || []).find((x) => x.category === c)?.count ?? 0);
  const breedCounts = BREED_ORDER.map((b) => (data.byBreed || []).find((x) => x.breed === b)?.count ?? 0);

  const rows = [];
  rows.push([]); rows.push([]); rows.push([]);
  const summaryLabelRow = rows.length;
  rows.push(['Summary']);

  const detailRows = [];
  detailRows.push(['Report type', data.period.type === 'monthly' ? 'Monthly' : 'Yearly (Annual)']);
  detailRows.push(['Period', periodLabel(data.period)]);
  detailRows.push(['Generated', new Date()]);
  detailRows.push(['Total animals registered', data.totalAnimals]);
  if (avg !== null) {
    detailRows.push([data.period.type === 'monthly' ? 'Average per day' : 'Average per month', Number(avg)]);
  }
  if (mc) {
    detailRows.push(['Most common category', `${CATEGORY_LABELS[mc.category] || mc.category} (${mc.count})`]);
  }
  detailRows.push(['Gender split', `Female ${female ? female.count : 0} · Male ${male ? male.count : 0}`]);
  const detailStart = rows.length;
  detailRows.forEach((dr) => rows.push([dr[0], dr[1]]));
  const detailEnd = rows.length - 1;
  rows.push([]);

  const breakdownLabelRow = rows.length;
  const labelRow = new Array(colCount).fill('');
  labelRow[0] = 'By Category';
  labelRow[3] = 'By Breed';
  if (isYearly) labelRow[6] = 'By Month';
  rows.push(labelRow);

  const headerRow = rows.length;
  const hdr = new Array(colCount).fill('');
  hdr[0] = 'Category'; hdr[1] = 'Count';
  hdr[3] = 'Breed'; hdr[4] = 'Count';
  if (isYearly) { hdr[6] = 'Month'; hdr[7] = 'Count'; }
  rows.push(hdr);

  const dataStart = rows.length;
  const maxData = isYearly
    ? Math.max(CATEGORY_ORDER.length, BREED_ORDER.length, (data.timeSeries || []).length)
    : Math.max(CATEGORY_ORDER.length, BREED_ORDER.length);
  for (let i = 0; i < maxData; i++) {
    const row = new Array(colCount).fill('');
    if (i < CATEGORY_ORDER.length) {
      row[0] = CATEGORY_LABELS[CATEGORY_ORDER[i]];
      row[1] = catCounts[i];
    }
    if (i < BREED_ORDER.length) {
      row[3] = BREED_LABELS[BREED_ORDER[i]];
      row[4] = breedCounts[i];
    }
    if (isYearly && i < (data.timeSeries || []).length) {
      row[6] = data.timeSeries[i].label;
      row[7] = data.timeSeries[i].count;
    }
    rows.push(row);
  }
  const catTotalRow = dataStart + CATEGORY_ORDER.length;
  const breedTotalRow = dataStart + BREED_ORDER.length;
  const monthTotalRow = isYearly ? dataStart + (data.timeSeries || []).length : null;
  const needed = Math.max(catTotalRow, breedTotalRow, monthTotalRow !== null ? monthTotalRow : 0) + 1;
  while (rows.length < needed) rows.push(new Array(colCount).fill(''));
  rows[catTotalRow][0] = 'Total';
  rows[catTotalRow][1] = data.totalAnimals;
  rows[breedTotalRow][3] = 'Total';
  rows[breedTotalRow][4] = data.totalAnimals;
  if (isYearly) {
    rows[monthTotalRow][6] = 'Total';
    rows[monthTotalRow][7] = data.totalAnimals;
  }

  const sheet = XLSX.utils.aoa_to_sheet(rows);


  if (!sheet['!merges']) sheet['!merges'] = [];
  for (let i = 0; i < detailRows.length; i++) {
    const r = detailStart + i;
    sheet['!merges'].push({ s: { r, c: 1 }, e: { r, c: lastCol } });
  }
  // styles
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

  const catDataEnd = dataStart + CATEGORY_ORDER.length - 1;
  const breedDataEnd = dataStart + BREED_ORDER.length - 1;
  styleCellBlock(sheet, dataStart, catDataEnd, 0, 2, [1]);
  styleCellBlock(sheet, dataStart, breedDataEnd, 3, 2, [1]);
  if (isYearly) {
    const monthDataEnd = dataStart + (data.timeSeries || []).length - 1;
    styleCellBlock(sheet, dataStart, monthDataEnd, 6, 2, [1]);
  }
  styleTotalBlock(sheet, catTotalRow, 0, 2);
  styleTotalBlock(sheet, breedTotalRow, 3, 2);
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

  // ===== Registrations sheet =====
  const regHeader = ['Ear Mark', 'Farm Reg. No.', 'Farmer Name', 'District', 'Category', 'Gender', 'Breed', 'Birth Date', 'Date Registered'];
  const regRows = (data.animals || []).map((a) => ([
    a.earMark,
    a.farmRegNumber,
    a.farmerName,
    a.district,
    CATEGORY_LABELS[a.category] || a.category,
    GENDER_LABELS[a.gender] || a.gender,
    BREED_LABELS[a.breed] || a.breed,
    new Date(a.birthDate),
    new Date(a.registeredAt),
  ]));
  const regAoa = [[], [], [], regHeader, ...regRows];
  const regSheet = XLSX.utils.aoa_to_sheet(regAoa);

  styleHeaderRow(regSheet, 3, regHeader.length);
  if (regRows.length > 0) {
    styleDataCells(regSheet, 4, 4 + regRows.length - 1, regHeader.length, []);
  }
  setColumnWidths(regSheet, [12, 14, 16, 14, 22, 10, 10, 14, 18]);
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
  wb.SheetNames.push('Registrations');
  wb.Sheets.Registrations = regSheet;

  XLSX.writeFile(wb, animalFileName(data.period));
  return wb;
}

