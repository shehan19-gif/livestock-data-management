import XLSX from 'xlsx-js-style';
import { readFileSync } from 'fs';
const src = readFileSync('./src/utils/exportToExcel.js','utf8')
  .replace("./excelStyles'", "./excelStyles.js'");
const blob = new Blob([src], {type:'text/javascript'});
const url = URL.createObjectURL(blob);
const mod = await import(url);
const api = await import('./src/api/reportsApi.js');
for (const type of ['monthly','yearly']) {
  const data = type === 'monthly'
    ? await api.getFarmReport({type:'monthly',month:9,year:2026})
    : await api.getFarmReport({type:'yearly',month:null,year:2026});
  const wb = mod.exportFarmReportToExcel(data);
  console.log('===', type, 'sheets:', wb.SheetNames);
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); // whole wb not per sheet; read back whole
    console.log(name, 'A1=', JSON.stringify(ws['A1'] && ws['A1'].v), 'fill=', JSON.stringify(ws['A1'] && ws['A1'].s && ws['A1'].s.fill), 'fontColor=', JSON.stringify(ws['A1'] && ws['A1'].s && ws['A1'].s.font && ws['A1'].s.font.color));
    console.log('   A2=', JSON.stringify(ws['A2'] && ws['A2'].v));
    console.log('   merges=', JSON.stringify(ws['!merges']));
    console.log('   dims=', ws['!ref'], 'rows=', ws['!rows']);
  }
}
URL.revokeObjectURL(url);