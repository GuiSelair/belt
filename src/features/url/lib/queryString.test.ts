import { describe, expect, it } from 'vitest';

import {
  applyQuery,
  parseQuery,
  type QueryArrayStyle,
  type QueryParam,
} from './queryString';

const sample = 'https://example.com/search?q=belt&tag=json&tag=xml';

function param(
  key: string,
  values: string[],
  style: QueryArrayStyle = 'repeat',
): QueryParam {
  return { id: key, key, values, style };
}

function rows(text: string) {
  return parseQuery(text).map(({ key, values, style }) => ({
    key,
    values,
    style,
  }));
}

describe('parseQuery', () => {
  it('groups repeated keys into one array row', () => {
    expect(rows(sample)).toEqual([
      { key: 'q', values: ['belt'], style: 'repeat' },
      { key: 'tag', values: ['json', 'xml'], style: 'repeat' },
    ]);
    expect(rows('https://example.com/search?tag=json&q=belt&tag=xml')).toEqual([
      { key: 'tag', values: ['json', 'xml'], style: 'repeat' },
      { key: 'q', values: ['belt'], style: 'repeat' },
    ]);

    const ids = parseQuery(sample).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id !== '')).toBe(true);
  });

  it('keeps comma-separated text as one value', () => {
    expect(rows('https://example.com/search?tag=json,xml')).toEqual([
      { key: 'tag', values: ['json,xml'], style: 'repeat' },
    ]);
  });

  it('reads a path or a query against the local base', () => {
    expect(rows('/search?tag=json')).toEqual([
      { key: 'tag', values: ['json'], style: 'repeat' },
    ]);
    expect(rows('?tag=json&tag=xml')).toEqual([
      { key: 'tag', values: ['json', 'xml'], style: 'repeat' },
    ]);
  });

  it('returns no rows when the text is not a URL', () => {
    expect(parseQuery('notes')).toEqual([]);
    expect(parseQuery('notes?draft')).toEqual([]);
  });
});

describe('applyQuery', () => {
  it('serializes each array style, including space encoding', () => {
    const base = 'https://example.com/search';

    expect(applyQuery(base, [param('tag', ['json', 'xml'], 'repeat')])).toEqual(
      { ok: true, text: `${base}?tag=json&tag=xml` },
    );
    expect(applyQuery(base, [param('q', ['hello world'], 'repeat')])).toEqual({
      ok: true,
      text: `${base}?q=hello+world`,
    });
    expect(applyQuery(base, [param('tag', ['json', 'xml'], 'comma')])).toEqual({
      ok: true,
      text: `${base}?tag=json,xml`,
    });
    expect(applyQuery(base, [param('tag', ['json', 'xml'], 'space')])).toEqual({
      ok: true,
      text: `${base}?tag=json%20xml`,
    });
    expect(applyQuery(base, [param('q', ['hello world'], 'space')])).toEqual({
      ok: true,
      text: `${base}?q=hello%20world`,
    });
    expect(applyQuery(base, [param('tag', ['json', 'xml'], 'pipe')])).toEqual({
      ok: true,
      text: `${base}?tag=json|xml`,
    });
  });

  it('serializes a key with several values', () => {
    const base = 'https://example.com/search';
    const values = ['json', 'xml', 'yaml'];

    expect(applyQuery(base, [param('tag', values, 'repeat')])).toEqual({
      ok: true,
      text: `${base}?tag=json&tag=xml&tag=yaml`,
    });
    expect(applyQuery(base, [param('tag', values, 'comma')])).toEqual({
      ok: true,
      text: `${base}?tag=json,xml,yaml`,
    });
    expect(applyQuery(base, [param('tag', values, 'space')])).toEqual({
      ok: true,
      text: `${base}?tag=json%20xml%20yaml`,
    });
    expect(applyQuery(base, [param('tag', values, 'pipe')])).toEqual({
      ok: true,
      text: `${base}?tag=json|xml|yaml`,
    });
  });

  it('adds, edits and removes parameters', () => {
    const parsed = parseQuery(sample);
    const added = applyQuery(sample, [...parsed, param('page', ['2'])]);
    expect(added).toEqual({
      ok: true,
      text: 'https://example.com/search?q=belt&tag=json&tag=xml&page=2',
    });

    const edited = applyQuery(
      sample,
      parsed.map((entry) =>
        entry.key === 'q' ? { ...entry, values: ['tools'] } : entry,
      ),
    );
    expect(edited).toEqual({
      ok: true,
      text: 'https://example.com/search?q=tools&tag=json&tag=xml',
    });

    const removed = applyQuery(
      sample,
      parsed.filter((entry) => entry.key !== 'tag'),
    );
    expect(removed).toEqual({
      ok: true,
      text: 'https://example.com/search?q=belt',
    });
  });

  it('omits an empty key and keeps an empty value', () => {
    const base = 'https://example.com/search';

    expect(applyQuery(base, [param('', ['x']), param('q', ['belt'])])).toEqual({
      ok: true,
      text: `${base}?q=belt`,
    });
    expect(applyQuery(base, [param('flag', [''])])).toEqual({
      ok: true,
      text: `${base}?flag=`,
    });
  });

  it('appends a query to a non-URL and rejects text that already has ?', () => {
    expect(applyQuery('notes', [param('q', ['belt'])])).toEqual({
      ok: true,
      text: 'notes?q=belt',
    });
    expect(applyQuery('notes?draft', [param('q', ['belt'])])).toEqual({
      ok: false,
      text: 'notes?draft',
      error: { message: 'This text has no place to put a query string.' },
    });
  });

  it('updates a path or query without rewriting the base', () => {
    expect(applyQuery('/search?tag=json', [param('tag', ['xml'])])).toEqual({
      ok: true,
      text: '/search?tag=xml',
    });
    expect(applyQuery('?tag=json', [param('tag', ['xml'])])).toEqual({
      ok: true,
      text: '?tag=xml',
    });
    expect(
      applyQuery('https://example.com/a%20b?q=belt#top', [
        param('q', ['tools']),
      ]),
    ).toEqual({
      ok: true,
      text: 'https://example.com/a%20b?q=tools#top',
    });
  });
});
