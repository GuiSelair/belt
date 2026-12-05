export const INITIAL_ROW_COUNT = 1;
export const INITIAL_COLUMN_COUNT = 1;
export const DEFAULT_CSV_FILE_NAME = 'data.csv';

export interface CellPosition {
  row: number;
  column: number;
}

export function createSheet(
  rowCount = INITIAL_ROW_COUNT,
  columnCount = INITIAL_COLUMN_COUNT,
): string[][] {
  return Array.from({ length: rowCount }, () =>
    Array.from({ length: columnCount }, () => ''),
  );
}

export function columnLabel(index: number) {
  let value = index + 1;
  let label = '';
  while (value > 0) {
    value -= 1;
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26);
  }
  return label;
}

export function cellLabel(
  rowIndex: number,
  columnIndex: number,
  headerRow = false,
) {
  const letter = columnLabel(columnIndex);
  if (headerRow && rowIndex === 0) return `Header, column ${letter}`;
  const number = headerRow ? rowIndex : rowIndex + 1;
  return `Row ${number}, column ${letter}`;
}

export function sheetSummary(
  rowCount: number,
  columnCount: number,
  headerRow = false,
) {
  const countedRows = headerRow ? Math.max(0, rowCount - 1) : rowCount;
  const columns = columnCount === 1 ? '1 column' : `${columnCount} columns`;
  const rows = countedRows === 1 ? '1 row' : `${countedRows} rows`;
  return `${columns}, ${rows}`;
}

export function clampCell(
  active: CellPosition,
  rowCount: number,
  columnCount: number,
): CellPosition {
  const row = Number.isFinite(active.row) ? active.row : 0;
  const column = Number.isFinite(active.column) ? active.column : 0;
  return {
    row: Math.min(Math.max(0, row), Math.max(0, rowCount - 1)),
    column: Math.min(Math.max(0, column), Math.max(0, columnCount - 1)),
  };
}

export function addRow(rows: string[][]) {
  const width = Math.max(1, rows[0]?.length ?? 0);
  const next = rows.slice();
  next.push(Array.from({ length: width }, () => ''));
  return next;
}

export function addColumn(rows: string[][]) {
  if (rows.length === 0) return [['']];
  return rows.map((row) => {
    const next = row.slice();
    next.push('');
    return next;
  });
}

export function removeRow(rows: string[][], index: number) {
  if (rows.length <= 1) return rows;
  if (index < 0 || index >= rows.length) return rows;
  return rows.filter((_, rowIndex) => rowIndex !== index);
}

export function removeColumn(rows: string[][], index: number) {
  const width = rows[0]?.length ?? 0;
  if (width <= 1) return rows;
  if (index < 0 || index >= width) return rows;
  return rows.map((row) =>
    row.filter((_, columnIndex) => columnIndex !== index),
  );
}

export function updateCell(
  rows: string[][],
  rowIndex: number,
  columnIndex: number,
  value: string,
) {
  const row = rows[rowIndex];
  if (!row || columnIndex < 0 || columnIndex >= row.length) return rows;
  if (row[columnIndex] === value) return rows;
  const next = rows.slice();
  const line = row.slice();
  line[columnIndex] = value;
  next[rowIndex] = line;
  return next;
}

export function csvFileName(name: string) {
  const segment = name.trim().split(/[/\\]/).filter(Boolean).at(-1) ?? '';
  const base = segment || 'data';
  return base.toLowerCase().endsWith('.csv') ? base : `${base}.csv`;
}
