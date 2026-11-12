import XLSX from 'xlsx-js-style';
import {
  addTitleBlock,
  styleHeaderRow,
  styleDataCells,
  setColumnWidths,
} from './excelStyles';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function periodLabel(p) {
  if (!p) return '';
  if (p.type === 'monthly') return `${MONTHS[p.month - 1]} ${p.year}`;
  return `Year ${p.year}`;
}
export function fileName(p) {
  if (!p) return 'farm-registration-report.xlsx';
  if (p.type === 'monthly') return `farm-registration-report-${p.year}-${String(p.month).padStart(2, '0')}.xlsx`;
  return `farm-registration-report-${p.year}.xlsx`;
}
function avgLine(d) {
  if (!d || d.totalFarms === 0) return '';
  if (d.period.type === 'monthly') {
    const days = d.timeSeries.length || 1;
    return (d.totalFarms / days).toFixed(1);
  }
  return (d.totalFarms / 12).toFixed(1);
}
export function exportFarmReportToExcel(data) {
  if (!data) return;
  const wb = XLSX.utils.book_new();
  const subtitle = `Farm Registration Report — ${periodLabel(data.period)}`;

  // ===== Summary sheet =====
  const summary = [
    [], [], [],
    ['Farm Registration Report'],
    ['Report type', data.period.type === 'monthly' ? 'Monthly' : 'Yearly (Annual)'],
    ['Period', periodLabel(data.period)],
    ['Generated', new Date().toISOString()],
    [],
    ['Total farms registered', data.totalFarms],
  ];
  const avg = avgLine(data);
  if (avg !== '') summary.push([data.period.type === 'monthly' ? 'Average per day' : 'Average per month', Number(avg)]);

  const summarySheet = XLSX.utils.aoa_to_sheet(summary);
  setColumnWidths(summarySheet, [26, 34]);
  addTitleBlock(summarySheet, 2, subtitle);
  const __r1 = summarySheet['!ref'] ? XLSX.utils.decode_range(summarySheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } };
  __r1.s.r = 0; __r1.s.c = 0;
  summarySheet['!ref'] = XLSX.utils.encode_range(__r1);
  wb.SheetNames.push('Summary');
  wb.Sheets.Summary = summarySheet;

  // ===== Registrations sheet =====
  const regHeader = ['Farm Registration Number', 'Farmer Name', 'NIC', 'Veterinary Division', 'Date Registered'];
  const regRows = (data.farms || []).map((f) => ([
    f.registrationNumber,
    f.farmerName,
    f.nic,
    f.veterinaryDivision,
    new Date(f.registeredAt),
  ]));
  const regAoa = [[], [], [], regHeader, ...regRows];
  const regSheet = XLSX.utils.aoa_to_sheet(regAoa);
  styleHeaderRow(regSheet, 3, regHeader.length);
  if (regRows.length > 0) {
    styleDataCells(regSheet, 4, 4 + regRows.length - 1, regHeader.length, []);
  }
  setColumnWidths(regSheet, [22, 20, 16, 24, 18]);
  addTitleBlock(regSheet, regHeader.length, subtitle);
  const __r2 = regSheet['!ref'] ? XLSX.utils.decode_range(regSheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: regHeader.length - 1 } };
  __r2.s.r = 0; __r2.s.c = 0;
  regSheet['!ref'] = XLSX.utils.encode_range(__r2);
  wb.SheetNames.push('Registrations');
  wb.Sheets.Registrations = regSheet;

  // ===== By Month sheet (yearly only) =====
  if (data.period.type === 'yearly') {
    const mHeader = ['Month', 'Count'];
    const mRows = (data.timeSeries || []).map((t) => ([t.label, t.count]));
    const mAoa = [[], [], [], mHeader, ...mRows];
    const mSheet = XLSX.utils.aoa_to_sheet(mAoa);
    styleHeaderRow(mSheet, 3, mHeader.length);
    if (mRows.length > 0) {
      styleDataCells(mSheet, 4, 4 + mRows.length - 1, mHeader.length, [1]);
    }
    setColumnWidths(mSheet, [12, 10]);
    addTitleBlock(mSheet, mHeader.length, subtitle);
    const __r3 = mSheet['!ref'] ? XLSX.utils.decode_range(mSheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: mHeader.length - 1 } };
    __r3.s.r = 0; __r3.s.c = 0;
    mSheet['!ref'] = XLSX.utils.encode_range(__r3);
    wb.SheetNames.push('By Month');
    wb.Sheets['By Month'] = mSheet;
  }

  XLSX.writeFile(wb, fileName(data.period));
  return wb;
}
export default { exportFarmReportToExcel, periodLabel, fileName };

