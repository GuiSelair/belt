import { describe, expect, it } from 'vitest';

import { decodeShareCode, encodeShareCode } from './shareCode';

describe('shareCode', () => {
  it('round-trips unicode code through a url-safe value', () => {
    const code = 'flowchart LR\n  A["Início ✓"] --> B{"Pronto?"}';
    const encoded = encodeShareCode(code);

    expect(encoded).toMatch(/^[\w-]+$/);
    expect(decodeShareCode(encoded)).toBe(code);
  });

  it('returns null for a missing or broken value', () => {
    expect(decodeShareCode(null)).toBeNull();
    expect(decodeShareCode('%%%')).toBeNull();
  });
});
