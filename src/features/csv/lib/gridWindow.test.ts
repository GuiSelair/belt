import { describe, expect, it } from 'vitest';

import {
  indexesInRange,
  scrollLeftForColumn,
  scrollTopForRow,
  visibleColumnRange,
  visibleRowRange,
} from './gridWindow';

describe('grid window', () => {
  it('windows rows under the sticky header and overscans', () => {
    expect(visibleRowRange(100, 0, 400)).toEqual({ start: 0, end: 15 });
    expect(visibleRowRange(100, 0, 0)).toEqual({ start: 0, end: 100 });
    expect(visibleRowRange(0, 0, 400)).toEqual({ start: 0, end: 0 });
  });

  it('windows columns after the gutter', () => {
    expect(visibleColumnRange(30, 0, 800)).toEqual({ start: 0, end: 7 });
    expect(visibleColumnRange(3, 0, 0)).toEqual({ start: 0, end: 3 });
  });

  it('pins an index that sits outside the window', () => {
    expect(indexesInRange(0, 3, 1)).toEqual([0, 1, 2]);
    expect(indexesInRange(0, 3, 8)).toEqual([0, 1, 2, 8]);
  });

  it('scrolls a row or column into view below the sticky edges', () => {
    expect(scrollTopForRow(0, 0, 400)).toBe(0);
    expect(scrollTopForRow(20, 0, 400)).toBe(480);
    expect(scrollTopForRow(2, 10, 0)).toBe(10);
    expect(scrollLeftForColumn(0, 0, 800)).toBe(0);
    expect(scrollLeftForColumn(10, 0, 800)).toBe(1140);
  });
});
