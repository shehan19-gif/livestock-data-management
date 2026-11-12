import XLSX from 'xlsx-js-style';

export const COLORS = {
  primary: '145C43',
  navy: '1B3A4B',
  surface: 'FFFFFF',
  primaryLight: 'E4EEE9',
  border: 'DCD5C4',
  textPrimary: '1F2A24',
};

const THIN_BORDER = {
  top: { style: 'thin', color: { rgb: COLORS.border } },
  bottom: { style: 'thin', color: { rgb: COLORS.border } },
  left: { style: 'thin', color: { rgb: COLORS.border } },
  right: { style: 'thin', color: { rgb: COLORS.border } },
};

export function addTitleBlock(sheet, columnCount, subtitle) {
  for (let c = 0; c < columnCount; c++) {
    sheet[XLSX.utils.encode_cell({ r: 0, c })] = {
      v: c === 0 ? 'Livestock Data Management System' : '',
      t: 's',
      s: {
        font: { bold: true, sz: 16, color: { rgb: COLORS.surface } },
        fill: { fgColor: { rgb: COLORS.primary } },
        alignment: { vertical: 'center', horizontal: 'center' },
      },
    };
    sheet[XLSX.utils.encode_cell({ r: 1, c })] = {
      v: c === 0 ? subtitle : '',
      t: 's',
      s: {
        font: { bold: true, color: { rgb: COLORS.navy } },
        alignment: { vertical: 'center' },
      },
    };
  }
  sheet['!merges'] = sheet['!merges'] || [];
  // remove existing title/subtitle merges if any
  sheet['!merges'] = sheet['!merges'].filter((m) => !(m.s.r === 0 || m.s.r === 1));
  sheet['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: columnCount - 1 } });
  sheet['!merges'].push({ s: { r: 1, c: 0 }, e: { r: 1, c: columnCount - 1 } });
  if (!sheet['!rows']) sheet['!rows'] = [];
  sheet['!rows'][0] = { hpt: 28 };
}

export function styleHeaderRow(sheet, rowIndex, columnCount) {
  for (let c = 0; c < columnCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c });
    if (sheet[ref]) {
      sheet[ref].s = {
        font: { bold: true, color: { rgb: COLORS.surface } },
        fill: { fgColor: { rgb: COLORS.navy } },
        alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
        border: THIN_BORDER,
      };
    }
  }
}

export function setColumnWidths(sheet, widths) {
  sheet['!cols'] = widths.map((w) => ({ wch: w }));
}

export function styleTotalRow(sheet, rowIndex, columnCount) {
  for (let c = 0; c < columnCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c });
    if (sheet[ref]) {
      sheet[ref].s = {
        font: { bold: true, color: { rgb: COLORS.textPrimary } },
        fill: { fgColor: { rgb: COLORS.primaryLight } },
        border: THIN_BORDER,
        alignment: { vertical: 'center' },
      };
    }
  }
}

export function styleDataCells(sheet, startRow, endRow, colCount, numberCols) {
  const nums = numberCols || [];
  for (let r = startRow; r <= endRow; r++) {
    for (let c = 0; c < colCount; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!sheet[ref]) continue;
      const isNum = nums.includes(c);
      const style = {
        border: THIN_BORDER,
        alignment: { horizontal: isNum ? 'right' : 'left', vertical: 'center' },
        font: { color: { rgb: COLORS.textPrimary } },
      };
      if (sheet[ref].t === 'd') {
        style.numFmt = 'd mmm yyyy';
      } else if (isNum) {
        style.numFmt = '0';
      }
      sheet[ref].s = style;
    }
  }
}

export function styleSectionLabel(sheet, rowIndex, columnCount) {
  for (let c = 0; c < columnCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c });
    if (sheet[ref]) {
      sheet[ref].s = {
        font: { bold: true, color: { rgb: COLORS.navy } },
        alignment: { vertical: 'center' },
      };
    }
  }
}

export function styleHeaderBlock(sheet, rowIndex, startCol, colCount) {
  for (let c = 0; c < colCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c: startCol + c });
    if (sheet[ref]) {
      sheet[ref].s = {
        font: { bold: true, color: { rgb: COLORS.surface } },
        fill: { fgColor: { rgb: COLORS.navy } },
        alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
        border: THIN_BORDER,
      };
    }
  }
}

export function styleCellBlock(sheet, startRow, endRow, startCol, colCount, numberCols) {
  const nums = numberCols || [];
  for (let r = startRow; r <= endRow; r++) {
    for (let c = 0; c < colCount; c++) {
      const ref = XLSX.utils.encode_cell({ r, c: startCol + c });
      if (!sheet[ref]) continue;
      const isNum = nums.includes(c);
      const style = {
        border: THIN_BORDER,
        alignment: { horizontal: isNum ? 'right' : 'left', vertical: 'center' },
        font: { color: { rgb: COLORS.textPrimary } },
      };
      if (sheet[ref].t === 'd') {
        style.numFmt = 'd mmm yyyy';
      } else if (isNum) {
        style.numFmt = '0';
      }
      sheet[ref].s = style;
    }
  }
}

export function styleTotalBlock(sheet, rowIndex, startCol, colCount) {
  for (let c = 0; c < colCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: rowIndex, c: startCol + c });
    if (sheet[ref]) {
      sheet[ref].s = {
        font: { bold: true, color: { rgb: COLORS.textPrimary } },
        fill: { fgColor: { rgb: COLORS.primaryLight } },
        border: THIN_BORDER,
        alignment: { vertical: 'center' },
      };
    }
  }
}

export function setPrintSetup(sheet) {
  sheet['!pageSetup'] = {
    orientation: 'landscape',
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
  };
  sheet['!printOptions'] = { centerHorizontal: true };
  sheet['!margins'] = { left: 0.5, right: 0.5, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };
  sheet['!header'] = 'Livestock Data Management System';
}
