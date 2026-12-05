import { describe, expect, it } from 'vitest';

import { parseCsv, serializeCsv } from './csvDocument';

const separators = [',', ';', '\t', '|'] as const;

function parsedRows(text: string, separator: string) {
  const result = parseCsv({ text, separator });
  if (!result.ok) throw new Error(result.error);
  return result.rows;
}

describe('parseCsv', () => {
  it('reads plain rows and drops a single trailing break', () => {
    expect(parsedRows('a,b\nc,d\n', ',')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(parsedRows('a,b\r\nc,d\r\n', ',')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('keeps a blank line and pads short rows', () => {
    expect(parsedRows('a,b\n\nc\n', ',')).toEqual([
      ['a', 'b'],
      ['', ''],
      ['c', ''],
    ]);
  });

  it('preserves spaces and a leading BOM', () => {
    expect(parsedRows('\uFEFFa , b\n', ',')).toEqual([['a ', ' b']]);
  });

  it('reads quoted commas, quotes and line breaks', () => {
    expect(parsedRows('"a,b","say ""hi"""\n"line\nbreak",c\n', ',')).toEqual([
      ['a,b', 'say "hi"'],
      ['line\nbreak', 'c'],
    ]);
  });

  it('uses each separator for plain and quoted fields', () => {
    for (const separator of separators) {
      const text = `a${separator}"b${separator}c"\n`;
      expect(parsedRows(text, separator)).toEqual([['a', `b${separator}c`]]);
    }
  });

  it('rejects an empty file, a bad separator and a broken quote', () => {
    expect(parseCsv({ text: '', separator: ',' })).toEqual({
      ok: false,
      error: 'This file has no rows.',
    });
    expect(parseCsv({ text: 'a,b', separator: ',,' }).ok).toBe(false);
    expect(parseCsv({ text: 'a,b', separator: '"' }).ok).toBe(false);
    expect(parseCsv({ text: '"open,b', separator: ',' })).toEqual({
      ok: false,
      error: 'Row 1 has an unclosed quote.',
    });
    expect(parseCsv({ text: '"a"b,c', separator: ',' })).toEqual({
      ok: false,
      error: 'Row 1 has text after a closing quote.',
    });
  });

  it('parses a few thousand plain rows', () => {
    const text = Array.from({ length: 2000 }, (_, index) => `r${index},v`).join(
      '\n',
    );
    const rows = parsedRows(text, ',');
    expect(rows).toHaveLength(2000);
    expect(rows[1999]).toEqual(['r1999', 'v']);
  });
});

describe('serializeCsv', () => {
  it('writes a BOM, CRLF and quotes only when needed', () => {
    const result = serializeCsv({
      rows: [
        ['Ana', 'a,b'],
        ['say "hi"', 'plain'],
      ],
      separator: ',',
    });

    expect(result).toEqual({
      ok: true,
      csv: '\uFEFFAna,"a,b"\r\n"say ""hi""",plain\r\n',
    });
  });

  it('round-trips every separator, including accents and breaks', () => {
    const rows = [
      ['João', 'line\nbreak'],
      ['c', 'd'],
    ];

    for (const separator of separators) {
      const csv = serializeCsv({ rows, separator });
      expect(csv.ok).toBe(true);
      if (!csv.ok) continue;
      expect(parseCsv({ text: csv.csv, separator })).toEqual({
        ok: true,
        rows,
      });
    }
  });

  it('rejects an empty sheet and a bad separator', () => {
    expect(serializeCsv({ rows: [], separator: ',' })).toEqual({
      ok: false,
      error: 'Add at least one row before exporting.',
    });
    expect(serializeCsv({ rows: [['a']], separator: '\n' }).ok).toBe(false);
  });
});
