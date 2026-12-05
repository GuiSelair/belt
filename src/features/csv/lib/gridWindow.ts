export const CSV_ROW_HEIGHT = 40;
export const CSV_HEADER_HEIGHT = 40;
export const CSV_COLUMN_WIDTH = 168;
export const CSV_GUTTER_WIDTH = 92;
export const CSV_ROW_OVERSCAN = 6;
export const CSV_COLUMN_OVERSCAN = 2;

export interface IndexRange {
  start: number;
  end: number;
}

export function visibleRowRange(
  rowCount: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight = CSV_ROW_HEIGHT,
  headerHeight = CSV_HEADER_HEIGHT,
  overscan = CSV_ROW_OVERSCAN,
): IndexRange {
  if (rowCount <= 0) return { start: 0, end: 0 };
  if (viewportHeight <= 0) return { start: 0, end: rowCount };

  const first = Math.floor((scrollTop - headerHeight) / rowHeight);
  const last = Math.ceil(
    (scrollTop + viewportHeight - headerHeight) / rowHeight,
  );
  const start = Math.max(0, first - overscan);
  const end = Math.min(rowCount, Math.max(start, last + overscan));
  return { start, end };
}

export function visibleColumnRange(
  columnCount: number,
  scrollLeft: number,
  viewportWidth: number,
  gutterWidth = CSV_GUTTER_WIDTH,
  columnWidth = CSV_COLUMN_WIDTH,
  overscan = CSV_COLUMN_OVERSCAN,
): IndexRange {
  if (columnCount <= 0) return { start: 0, end: 0 };
  if (viewportWidth <= 0) return { start: 0, end: columnCount };

  const first = Math.floor((scrollLeft - gutterWidth) / columnWidth);
  const last = Math.ceil(
    (scrollLeft + viewportWidth - gutterWidth) / columnWidth,
  );
  const start = Math.max(0, first - overscan);
  const end = Math.min(columnCount, Math.max(start, last + overscan));
  return { start, end };
}

/** Keeps a focused row or column mounted even when it sits outside the window. */
export function indexesInRange(start: number, end: number, pinned: number) {
  const indexes: number[] = [];
  for (let index = start; index < end; index += 1) indexes.push(index);
  if (pinned >= start && pinned < end) return indexes;
  if (pinned >= 0) indexes.push(pinned);
  return indexes;
}

export function scrollTopForRow(
  row: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight = CSV_ROW_HEIGHT,
  headerHeight = CSV_HEADER_HEIGHT,
) {
  if (viewportHeight <= 0) return scrollTop;
  const rowTop = headerHeight + row * rowHeight;
  const rowBottom = rowTop + rowHeight;
  const visibleTop = scrollTop + headerHeight;
  const visibleBottom = scrollTop + viewportHeight;
  if (rowTop < visibleTop) return rowTop - headerHeight;
  if (rowBottom > visibleBottom) return rowBottom - viewportHeight;
  return scrollTop;
}

export function scrollLeftForColumn(
  column: number,
  scrollLeft: number,
  viewportWidth: number,
  gutterWidth = CSV_GUTTER_WIDTH,
  columnWidth = CSV_COLUMN_WIDTH,
) {
  if (viewportWidth <= 0) return scrollLeft;
  const columnLeft = gutterWidth + column * columnWidth;
  const columnRight = columnLeft + columnWidth;
  const visibleLeft = scrollLeft + gutterWidth;
  const visibleRight = scrollLeft + viewportWidth;
  if (columnLeft < visibleLeft) return columnLeft - gutterWidth;
  if (columnRight > visibleRight) return columnRight - viewportWidth;
  return scrollLeft;
}
