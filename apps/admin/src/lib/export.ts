/**
 * تصدير الجداول إلى Excel (مع اتجاه من اليمين لليسار) و CSV.
 * مكتبة exceljs تُحمّل عند أول تصدير فقط.
 */
export interface ExportColumn {
  header: string;
  key: string;
  width?: number;
  type?: 'text' | 'number' | 'money' | 'date';
}

export interface ExportSheet {
  name: string;
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
  title?: string;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportExcel(fileName: string, sheets: ExportSheet[]): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'نظام جمعية البركة لحفظ النعمة';
  workbook.created = new Date();

  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheet.name.slice(0, 31), { views: [{ rightToLeft: true, state: 'frozen', ySplit: sheet.title ? 2 : 1 }] });
    let headerRow = 1;
    if (sheet.title) {
      ws.mergeCells(1, 1, 1, Math.max(sheet.columns.length, 1));
      const t = ws.getCell(1, 1);
      t.value = sheet.title;
      t.font = { bold: true, size: 14, color: { argb: 'FF105C33' } };
      t.alignment = { horizontal: 'right' };
      headerRow = 2;
    }
    ws.getRow(headerRow).values = sheet.columns.map((c) => c.header);
    ws.columns.forEach((col, i) => {
      col.width = sheet.columns[i]?.width ?? 18;
    });
    const header = ws.getRow(headerRow);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF105C33' } };
    header.alignment = { vertical: 'middle', horizontal: 'right' };
    header.height = 22;

    for (const row of sheet.rows) {
      const added = ws.addRow(
        sheet.columns.map((c) => {
          const v = row[c.key];
          if (v == null) return '';
          if (c.type === 'number' || c.type === 'money') return Number(v);
          return v;
        }),
      );
      sheet.columns.forEach((c, i) => {
        if (c.type === 'money') added.getCell(i + 1).numFmt = '#,##0.00';
        if (c.type === 'number') added.getCell(i + 1).numFmt = '#,##0.##';
      });
      added.alignment = { horizontal: 'right' };
    }
    ws.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: Math.max(sheet.columns.length, 1) } };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${fileName}.xlsx`,
  );
}

export function exportCsv(fileName: string, columns: ExportColumn[], rows: Record<string, unknown>[]): void {
  const escape = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map((c) => escape(c.header)).join(','), ...rows.map((r) => columns.map((c) => escape(r[c.key])).join(','))];
  // BOM ليفتح الملف بالعربية الصحيحة في Excel
  downloadBlob(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `${fileName}.csv`);
}

export function fileStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
