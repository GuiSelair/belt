export interface ParseCsvRequest {
  text: string;
  separator: string;
}

export type ParseCsvResult =
  { ok: true; rows: string[][] } | { ok: false; error: string };

export interface SerializeCsvRequest {
  rows: string[][];
  separator: string;
}

export type SerializeCsvResult =
  { ok: true; csv: string } | { ok: false; error: string };

const QUOTE = '"';
const SEPARATOR_ERROR =
  'The separator must be a single character other than a quote or a line break.';

type FieldEnd = 'separator' | 'newline' | 'end';

interface ReadField {
  value: string;
  next: number;
  end: FieldEnd;
}

export function isCsvSeparator(separator: string) {
  return (
    separator.length === 1 &&
    separator !== QUOTE &&
    separator !== '\n' &&
    separator !== '\r'
  );
}

function fail(error: string): ParseCsvResult {
  return { ok: false, error };
}

function stripBom(text: string) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function stripOneTrailingBreak(source: string) {
  if (source.endsWith('\r\n')) return source.slice(0, -2);
  if (source.endsWith('\n') || source.endsWith('\r')) {
    return source.slice(0, -1);
  }
  return source;
}

function skipBreak(source: string, index: number) {
  if (source[index] === '\r' && source[index + 1] === '\n') return index + 2;
  return index + 1;
}

/** Rows of a file that never uses quotes. Native split stays cheap on big files. */
function parsePlain(source: string, separator: string): string[][] {
  const endedWithBreak = source.endsWith('\n') || source.endsWith('\r');
  const body = stripOneTrailingBreak(source);
  if (body.length === 0) return endedWithBreak ? [['']] : [];
  return body.split(/\r\n|\n|\r/).map((line) => line.split(separator));
}

function readPlainField(
  source: string,
  start: number,
  separator: string,
): ReadField {
  const length = source.length;
  for (let index = start; index < length; index += 1) {
    const char = source[index];
    if (char === separator) {
      return {
        value: source.slice(start, index),
        next: index + 1,
        end: 'separator',
      };
    }
    if (char === '\n' || char === '\r') {
      return {
        value: source.slice(start, index),
        next: skipBreak(source, index),
        end: 'newline',
      };
    }
  }

  return { value: source.slice(start), next: length, end: 'end' };
}

function readQuotedField(
  source: string,
  start: number,
  separator: string,
): ReadField | { error: 'unclosed' | 'trailing' } {
  const parts: string[] = [];
  let chunkStart = start + 1;
  let index = start + 1;
  const length = source.length;
  let closed = false;

  while (index < length) {
    if (source[index] !== QUOTE) {
      index += 1;
      continue;
    }
    parts.push(source.slice(chunkStart, index));
    if (source[index + 1] === QUOTE) {
      parts.push(QUOTE);
      index += 2;
      chunkStart = index;
      continue;
    }
    closed = true;
    index += 1;
    break;
  }

  if (!closed) return { error: 'unclosed' };

  const value = parts.length === 1 ? (parts[0] ?? '') : parts.join('');
  if (index >= length) return { value, next: index, end: 'end' };

  const boundary = source[index];
  if (boundary === separator) {
    return { value, next: index + 1, end: 'separator' };
  }
  if (boundary === '\n' || boundary === '\r') {
    return { value, next: skipBreak(source, index), end: 'newline' };
  }
  return { error: 'trailing' };
}

function parseQuoted(source: string, separator: string): ParseCsvResult {
  const rows: string[][] = [];
  let row: string[] = [];
  let index = 0;
  let rowNumber = 1;
  const length = source.length;

  while (index < length) {
    const field =
      source[index] === QUOTE
        ? readQuotedField(source, index, separator)
        : readPlainField(source, index, separator);

    if ('error' in field) {
      const error =
        field.error === 'unclosed'
          ? `Row ${rowNumber} has an unclosed quote.`
          : `Row ${rowNumber} has text after a closing quote.`;
      return fail(error);
    }

    row.push(field.value);
    index = field.next;

    if (field.end === 'newline') {
      rows.push(row);
      row = [];
      rowNumber += 1;
      continue;
    }

    if (field.end === 'end') {
      rows.push(row);
      return { ok: true, rows };
    }
  }

  if (row.length > 0) {
    row.push('');
    rows.push(row);
  }

  return { ok: true, rows };
}

function rectangularize(rows: string[][]): string[][] {
  let width = 0;
  for (const row of rows) {
    if (row.length > width) width = row.length;
  }
  if (width === 0) return rows.map(() => ['']);

  return rows.map((row) => {
    if (row.length === width) return row;
    const next = row.slice();
    for (let index = row.length; index < width; index += 1) next.push('');
    return next;
  });
}

export function parseCsv({ text, separator }: ParseCsvRequest): ParseCsvResult {
  if (!isCsvSeparator(separator)) return fail(SEPARATOR_ERROR);

  const source = stripBom(text);
  if (source.length === 0) return fail('This file has no rows.');

  const parsed = source.includes(QUOTE)
    ? parseQuoted(source, separator)
    : { ok: true as const, rows: parsePlain(source, separator) };

  if (!parsed.ok) return parsed;
  if (parsed.rows.length === 0) return fail('This file has no rows.');
  return { ok: true, rows: rectangularize(parsed.rows) };
}

function quoteCell(cell: string, separator: string) {
  if (
    cell.includes(QUOTE) ||
    cell.includes(separator) ||
    cell.includes('\n') ||
    cell.includes('\r')
  ) {
    return `${QUOTE}${cell.replaceAll(QUOTE, '""')}${QUOTE}`;
  }
  return cell;
}

export function serializeCsv({
  rows,
  separator,
}: SerializeCsvRequest): SerializeCsvResult {
  if (!isCsvSeparator(separator)) {
    return { ok: false, error: SEPARATOR_ERROR };
  }
  if (rows.length === 0) {
    return { ok: false, error: 'Add at least one row before exporting.' };
  }

  const lines = new Array<string>(rows.length);
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index] ?? [];
    const cells = new Array<string>(row.length);
    for (let column = 0; column < row.length; column += 1) {
      cells[column] = quoteCell(row[column] ?? '', separator);
    }
    lines[index] = cells.join(separator);
  }

  return { ok: true, csv: `\uFEFF${lines.join('\r\n')}\r\n` };
}
