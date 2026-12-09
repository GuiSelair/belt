import { offsetToLineColumn } from '@/lib/textPosition';

import { parseJson } from '@/features/json/lib/parseJson';
import { printJson } from '@/features/json/lib/printJson';
import type { JsonPositionedMessage } from '@/features/json/lib/types';

export type JsonStringifyDirection = 'to-json' | 'stringify';

export interface ConvertJsonStringifyRequest {
  text: string;
  direction: JsonStringifyDirection;
  indent: string;
}

export type ConvertJsonStringifyResult =
  { ok: true; output: string } | { ok: false; error: JsonPositionedMessage };

const SIMPLE_ESCAPES: Record<string, string> = {
  '"': '"',
  '\\': '\\',
  '/': '/',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
};

function fail(
  text: string,
  message: string,
  offset: number,
): ConvertJsonStringifyResult {
  const clamped = Math.min(Math.max(offset, 0), text.length);
  return {
    ok: false,
    error: {
      message,
      offset: clamped,
      ...offsetToLineColumn(text, clamped),
    },
  };
}

function valueOffset(text: string) {
  let index = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (index < text.length) {
    const char = text[index];
    if (char !== ' ' && char !== '\n' && char !== '\r' && char !== '\t') {
      return index;
    }
    index++;
  }
  return index;
}

function decodeStringToken(raw: string) {
  const chars: string[] = [];
  const offsets: number[] = [];
  let index = 1;

  while (index < raw.length - 1) {
    const start = index;
    if (raw[index] === '\\') {
      const escape = raw[index + 1];
      if (escape === 'u') {
        const code = Number.parseInt(raw.slice(index + 2, index + 6), 16);
        chars.push(String.fromCharCode(code));
        offsets.push(start);
        index += 6;
        continue;
      }
      chars.push(SIMPLE_ESCAPES[escape] ?? '');
      offsets.push(start);
      index += 2;
      continue;
    }
    chars.push(raw[index]);
    offsets.push(start);
    index++;
  }

  offsets.push(index);
  return { text: chars.join(''), offsets };
}

function stringifyJson(text: string): ConvertJsonStringifyResult {
  if (text.trim() === '') {
    return fail(text, 'Paste JSON to stringify.', 0);
  }

  const parsed = parseJson(text);
  if (!parsed.ok) return parsed;

  try {
    return {
      ok: true,
      output: JSON.stringify(printJson(parsed.value, { indent: '' })),
    };
  } catch {
    return fail(text, 'This JSON cannot be stringified.', valueOffset(text));
  }
}

function toFormattedJson(
  text: string,
  indent: string,
): ConvertJsonStringifyResult {
  if (text.trim() === '') {
    return fail(text, 'Paste a JSON.stringify string.', 0);
  }

  const parsed = parseJson(text);
  if (!parsed.ok) return parsed;
  if (parsed.value.kind !== 'string') {
    return fail(
      text,
      'Expected a JSON string produced by JSON.stringify.',
      valueOffset(text),
    );
  }

  const start = valueOffset(text);
  const decoded = decodeStringToken(parsed.value.raw);
  const inner = parseJson(decoded.text);
  if (!inner.ok) {
    const relative =
      decoded.offsets[
        Math.min(inner.error.offset, decoded.offsets.length - 1)
      ] ?? 0;
    return fail(
      text,
      `This string does not contain valid JSON: ${inner.error.message}`,
      start + relative,
    );
  }

  return { ok: true, output: printJson(inner.value, { indent }) };
}

export function convertJsonStringify({
  text,
  direction,
  indent,
}: ConvertJsonStringifyRequest): ConvertJsonStringifyResult {
  if (direction === 'stringify') return stringifyJson(text);
  return toFormattedJson(text, indent);
}
