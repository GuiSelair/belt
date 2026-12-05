import { describe, expect, it } from 'vitest';

import {
  addColumn,
  addRow,
  cellLabel,
  clampCell,
  columnLabel,
  createSheet,
  csvFileName,
  removeColumn,
  removeRow,
  sheetSummary,
  updateCell,
} from './sheet';

describe('sheet editing', () => {
  it('labels columns past Z', () => {
    expect(columnLabel(0)).toBe('A');
    expect(columnLabel(25)).toBe('Z');
    expect(columnLabel(26)).toBe('AA');
    expect(cellLabel(0, 1)).toBe('Row 1, column B');
    expect(cellLabel(0, 0, true)).toBe('Header, column A');
    expect(cellLabel(1, 0, true)).toBe('Row 1, column A');
  });

  it('adds and removes rows and columns without emptying the sheet', () => {
    const sheet = createSheet(1, 1);
    const wider = addColumn(addRow(sheet));
    expect(wider).toEqual([
      ['', ''],
      ['', ''],
    ]);
    expect(removeRow(wider, 0)).toEqual([['', '']]);
    expect(removeRow([['a']], 0)).toEqual([['a']]);
    expect(removeColumn([['a']], 0)).toEqual([['a']]);
  });

  it('updates one cell and keeps the other references', () => {
    const sheet = [
      ['a', 'b'],
      ['c', 'd'],
    ];
    const next = updateCell(sheet, 0, 1, 'B');
    expect(next[0]).toEqual(['a', 'B']);
    expect(next[1]).toBe(sheet[1]);
    expect(updateCell(sheet, 0, 1, 'b')).toBe(sheet);
    expect(updateCell(sheet, 4, 0, 'x')).toBe(sheet);
  });

  it('clamps the active cell and builds a file name', () => {
    expect(clampCell({ row: 9, column: 9 }, 2, 3)).toEqual({
      row: 1,
      column: 2,
    });
    expect(sheetSummary(1, 1)).toBe('1 column, 1 row');
    expect(sheetSummary(1, 1, true)).toBe('1 column, 0 rows');
    expect(createSheet()).toEqual([['']]);
    expect(csvFileName('  people.txt ')).toBe('people.txt.csv');
    expect(csvFileName('folder/report.CSV')).toBe('report.CSV');
    expect(csvFileName('   ')).toBe('data.csv');
  });
});
