import XLSX from 'xlsx-js-style';
import { CATEGORY_LABELS, BREED_LABELS, GENDER_LABELS, CATEGORY_ORDER, BREED_ORDER } from './animalLabels.js';
import { addTitleBlock, styleHeaderRow, setColumnWidths, styleTotalRow, styleDataCells, styleSectionLabel } from './excelStyles.js';
import { readFileSync } from 'fs';

// read current export source? Instead just re-export by dynamic import of original via file URL with extension fix is hard.
// We'll instead exec the original module text with patched imports.
const src = readFileSync('./src/utils/exportAnimalReportToExcel.js','utf8')
  .replace("./animalLabels'", "./animalLabels.js'")
  .replace("./excelStyles'", "./excelStyles.js'");
const blob = new Blob([src], {type:'text/javascript'});
const url = URL.createObjectURL(blob);
const mod = await import(url);
const api = await import('./src/api/animalReportsApi.js');
const data = await api.getAnimalReport({type:'monthly',month:10,year:2026});
const wb = mod.exportAnimalReportToExcel(data);
for (const name of wb.SheetNames) {
  const ws = wb.Sheets[name];
  console.log(name, 'A1=', JSON.stringify(ws['A1'] && ws['A1'].v), 'merges=', JSON.stringify(ws['!merges']));
}
URL.revokeObjectURL(url);
