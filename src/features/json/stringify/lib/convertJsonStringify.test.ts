import { describe, expect, it } from 'vitest';

import { parseJson } from '@/features/json/lib/parseJson';

import { convertJsonStringify } from './convertJsonStringify';

function toJson(text: string, indent = '  ') {
  return convertJsonStringify({ text, direction: 'to-json', indent });
}

function stringify(text: string) {
  return convertJsonStringify({ text, direction: 'stringify', indent: '  ' });
}

describe('convertJsonStringify', () => {
  it('turns a JSON.stringify string into formatted JSON', () => {
    expect(toJson(JSON.stringify('{"name":"Belt","ok":true}'))).toEqual({
      ok: true,
      output: '{\n  "name": "Belt",\n  "ok": true\n}',
    });
  });

  it('formats with four spaces or a tab', () => {
    const input = JSON.stringify('{"a":1}');

    expect(toJson(input, '    ')).toEqual({
      ok: true,
      output: '{\n    "a": 1\n}',
    });
    expect(toJson(input, '\t')).toEqual({
      ok: true,
      output: '{\n\t"a": 1\n}',
    });
  });

  it('turns formatted JSON into a JSON.stringify string', () => {
    expect(stringify('{\n  "name": "Belt",\n  "ok": true\n}')).toEqual({
      ok: true,
      output: JSON.stringify('{"name":"Belt","ok":true}'),
    });
  });

  it('round-trips without dropping big numbers or string escapes', () => {
    const pretty = '{\n  "id": 9007199254740993,\n  "name": "caf\\u00e9"\n}';
    const stringified = stringify(pretty);

    expect(stringified).toEqual({
      ok: true,
      output: JSON.stringify('{"id":9007199254740993,"name":"caf\\u00e9"}'),
    });
    if (!stringified.ok) return;
    expect(toJson(stringified.output)).toEqual({ ok: true, output: pretty });
  });

  it('keeps unicode text and ignores space around the string', () => {
    const input = `\n  ${JSON.stringify('{"city":"São Paulo"}')}  \n`;

    expect(toJson(input)).toEqual({
      ok: true,
      output: '{\n  "city": "São Paulo"\n}',
    });
  });

  it('rejects empty input, objects, and strings that are not JSON', () => {
    expect(toJson('   ')).toEqual({
      ok: false,
      error: expect.objectContaining({
        message: 'Paste a JSON.stringify string.',
      }),
    });
    expect(stringify('  \n')).toEqual({
      ok: false,
      error: expect.objectContaining({
        message: 'Paste JSON to stringify.',
      }),
    });
    expect(toJson('{"a":1}')).toEqual({
      ok: false,
      error: expect.objectContaining({
        message: 'Expected a JSON string produced by JSON.stringify.',
        line: 1,
        column: 1,
      }),
    });
    expect(toJson('"hello"')).toEqual({
      ok: false,
      error: expect.objectContaining({
        message: expect.stringMatching(/does not contain valid JSON/i),
      }),
    });
  });

  it('reports invalid JSON with the original position', () => {
    const outer = toJson('{"a": 1,}');
    const parsed = parseJson('{"a": 1,}');

    expect(outer).toEqual(parsed);
  });

  it('points at the broken JSON inside the string', () => {
    const result = toJson('"{\\"a\\":"');

    expect(result).toEqual({
      ok: false,
      error: expect.objectContaining({
        message: expect.stringMatching(
          /does not contain valid JSON: Unexpected end of input/,
        ),
        offset: 8,
        line: 1,
        column: 9,
      }),
    });
  });
});
