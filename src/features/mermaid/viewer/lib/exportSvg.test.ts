import { describe, expect, it } from 'vitest';

import { readSvgSize, withPixelSize } from './exportSvg';

describe('readSvgSize', () => {
  it('reads the size from the viewBox', () => {
    expect(
      readSvgSize('<svg width="100%" viewBox="-8 -8 320.5 140"></svg>'),
    ).toEqual({ width: 320.5, height: 140 });
  });

  it('falls back to a default size without a viewBox', () => {
    expect(readSvgSize('<svg></svg>')).toEqual({ width: 800, height: 600 });
  });
});

describe('withPixelSize', () => {
  it('replaces the relative width of the root element only', () => {
    const svg =
      '<svg id="a" width="100%" viewBox="0 0 10 20"><rect width="5"/></svg>';

    expect(withPixelSize(svg, { width: 10, height: 20 })).toBe(
      '<svg width="10" height="20" id="a" viewBox="0 0 10 20"><rect width="5"/></svg>',
    );
  });
});
