import { describe, expect, it } from 'vitest';

import { convertUrl } from './convertUrl';

const textWithSpaceAndAccent = 'https://example.com/search?q=hello café';
const encodedSpaceAndAccent = 'https://example.com/search?q=hello%20caf%C3%A9';

describe('convertUrl', () => {
  it('percent-encodes spaces and non-ASCII characters with encodeURI', () => {
    expect(
      convertUrl({ text: textWithSpaceAndAccent, direction: 'encode' }),
    ).toEqual({ ok: true, output: encodedSpaceAndAccent });
    expect(
      convertUrl({
        text: 'https://example.com/a/b?x=1&y=2#z',
        direction: 'encode',
      }),
    ).toEqual({
      ok: true,
      output: 'https://example.com/a/b?x=1&y=2#z',
    });
  });

  it('decodes a percent-encoded URL with decodeURI', () => {
    expect(
      convertUrl({ text: encodedSpaceAndAccent, direction: 'decode' }),
    ).toEqual({ ok: true, output: textWithSpaceAndAccent });
  });

  it('rejects an invalid percent-escape', () => {
    expect(convertUrl({ text: '%', direction: 'decode' })).toEqual({
      ok: false,
      error: { message: 'This URL contains an invalid escape sequence.' },
    });
    expect(
      convertUrl({ text: 'https://example.com/%ZZ', direction: 'decode' }),
    ).toEqual({
      ok: false,
      error: { message: 'This URL contains an invalid escape sequence.' },
    });
  });

  it('rejects empty input', () => {
    expect(convertUrl({ text: '   ', direction: 'encode' })).toEqual({
      ok: false,
      error: { message: 'Paste a URL first.' },
    });
    expect(convertUrl({ text: '', direction: 'decode' })).toEqual({
      ok: false,
      error: { message: 'Paste a URL first.' },
    });
  });
});
