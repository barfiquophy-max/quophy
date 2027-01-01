import ExcelJS from 'exceljs';
import type { CurrencyConfig } from './currency.js';

export interface ClientSheetRow {
  name: string;
  quantity: number;
  unitPrice: number;
}

const THIN_BLACK: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: 'FF000000' } };

/**
 * Adds a client-ready 4-column stock sheet matching the user's spreadsheet format:
 *   Product | Quantity | Unit Price (currency) | Expected Total
 * followed by a highlighted red "Expected Amount" grand total row.
 */
export function addClientStockSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  rows: ClientSheetRow[],
  currency: CurrencyConfig
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = [
    { key: 'name', width: 32 },
    { key: 'quantity', width: 16 },
    { key: 'unitPrice', width: 18 },
    { key: 'expectedTotal', width: 18 },
  ];

  const headerRow = sheet.addRow(['Product', 'Quantity', 'Unit Price', 'Expected Total']);
  headerRow.height = 24;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNumber === 1 ? 'left' : colNumber === 2 ? 'center' : 'right',
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' },
    };
    cell.border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };
  });

  const firstDataRow = 2;
  rows.forEach((item, idx) => {
    const rowNumber = firstDataRow + idx;
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    const lineTotal = Number((qty * price).toFixed(2));

    const row = sheet.addRow([
      item.name,
      qty,
      price,
      { formula: `B${rowNumber}*C${rowNumber}`, result: lineTotal },
    ]);
    row.height = 21;

    row.getCell(1).font = { name: 'Times New Roman', size: 11 };
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(1).border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };

    row.getCell(2).font = { name: 'Times New Roman', size: 11 };
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(2).border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };

    row.getCell(3).font = { name: 'Times New Roman', size: 11 };
    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(3).numFmt = currency.excelNumFmt;
    row.getCell(3).border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };

    row.getCell(4).font = { name: 'Times New Roman', size: 11 };
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(4).numFmt = '#,##0.00';
    row.getCell(4).border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };
  });

  const lastDataRow = firstDataRow + rows.length - 1;
  const grandTotal = Number(
    rows.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0).toFixed(2)
  );

  const totalRow = sheet.addRow([
    'Expected Amount',
    '',
    '',
    rows.length > 0
      ? { formula: `SUM(D${firstDataRow}:D${lastDataRow})`, result: grandTotal }
      : grandTotal,
  ]);
  totalRow.height = 24;

  totalRow.getCell(1).font = { name: 'Times New Roman', size: 11, bold: true };
  totalRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
  totalRow.getCell(1).border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };

  const totalCell = totalRow.getCell(4);
  totalCell.font = {
    name: 'Times New Roman',
    size: 12,
    bold: true,
    underline: 'double',
    color: { argb: 'FF000000' },
  };
  totalCell.alignment = { vertical: 'middle', horizontal: 'center' };
  totalCell.numFmt = currency.excelNumFmt;
  totalCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFF0000' },
  };
  totalCell.border = { top: THIN_BLACK, left: THIN_BLACK, bottom: THIN_BLACK, right: THIN_BLACK };

  return sheet;
}
