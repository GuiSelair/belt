'use client';

import { memo, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, UIEvent } from 'react';

import { Box, Flex, IconButton, chakra } from '@chakra-ui/react';
import { Trash2 } from 'lucide-react';

import {
  CSV_COLUMN_WIDTH,
  CSV_GUTTER_WIDTH,
  CSV_HEADER_HEIGHT,
  CSV_ROW_HEIGHT,
  indexesInRange,
  scrollLeftForColumn,
  scrollTopForRow,
  visibleColumnRange,
  visibleRowRange,
} from './lib/gridWindow';
import { cellLabel, columnLabel, type CellPosition } from './lib/sheet';

interface CsvGridProps {
  rows: string[][];
  active: CellPosition;
  disabled?: boolean;
  canRemoveRow: boolean;
  canRemoveColumn: boolean;
  onActiveChange(next: CellPosition): void;
  onCellChange(row: number, column: number, value: string): void;
  onRemoveRow(index: number): void;
  onRemoveColumn(index: number): void;
}

interface CsvDataRowProps {
  rowIndex: number;
  cells: string[];
  activeColumn: number | null;
  columnStart: number;
  columnEnd: number;
  disabled: boolean;
  canRemove: boolean;
  onActivate(next: CellPosition): void;
  onChange(row: number, column: number, value: string): void;
  onMove(rowDelta: number, columnDelta: number): void;
  onRemove(index: number): void;
}

function handleCellKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  onMove: CsvDataRowProps['onMove'],
) {
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    onMove(-1, 0);
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'Enter') {
    event.preventDefault();
    onMove(1, 0);
    return;
  }

  const input = event.currentTarget;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? 0;
  if (event.key === 'ArrowLeft' && start === 0 && end === 0) {
    event.preventDefault();
    onMove(0, -1);
    return;
  }
  if (
    event.key === 'ArrowRight' &&
    start === input.value.length &&
    end === input.value.length
  ) {
    event.preventDefault();
    onMove(0, 1);
  }
}

const CsvDataRow = memo(function CsvDataRow({
  rowIndex,
  cells,
  activeColumn,
  columnStart,
  columnEnd,
  disabled,
  canRemove,
  onActivate,
  onChange,
  onMove,
  onRemove,
}: CsvDataRowProps) {
  const columns = indexesInRange(
    columnStart,
    Math.min(columnEnd, cells.length),
    activeColumn ?? -1,
  );

  function handleRemove() {
    onRemove(rowIndex);
  }

  return (
    <Box
      role="row"
      aria-rowindex={rowIndex + 2}
      position="absolute"
      top={`${CSV_HEADER_HEIGHT + rowIndex * CSV_ROW_HEIGHT}px`}
      left="0"
      w="100%"
      h={`${CSV_ROW_HEIGHT}px`}
    >
      <Flex
        role="rowheader"
        aria-colindex={1}
        position="sticky"
        left="0"
        zIndex="1"
        align="center"
        justify="space-between"
        w={`${CSV_GUTTER_WIDTH}px`}
        h="100%"
        px="1"
        bg="bg.subtle"
        borderRightWidth="1px"
        borderBottomWidth="1px"
        borderColor="border.muted"
        boxSizing="border-box"
      >
        <chakra.span fontSize="xs" color="fg.muted" fontFamily="mono">
          {rowIndex + 1}
        </chakra.span>
        <IconButton
          aria-label={`Remove row ${rowIndex + 1}`}
          variant="ghost"
          size="xs"
          tabIndex={-1}
          disabled={disabled || !canRemove}
          onClick={handleRemove}
        >
          <Trash2 aria-hidden="true" size={14} />
        </IconButton>
      </Flex>
      {columns.map((columnIndex) => (
        <CsvCell
          key={columnIndex}
          rowIndex={rowIndex}
          columnIndex={columnIndex}
          value={cells[columnIndex] ?? ''}
          active={columnIndex === activeColumn}
          disabled={disabled}
          onActivate={onActivate}
          onChange={onChange}
          onMove={onMove}
        />
      ))}
    </Box>
  );
});

interface CsvCellProps {
  rowIndex: number;
  columnIndex: number;
  value: string;
  active: boolean;
  disabled: boolean;
  onActivate(next: CellPosition): void;
  onChange(row: number, column: number, value: string): void;
  onMove(rowDelta: number, columnDelta: number): void;
}

function CsvCell({
  rowIndex,
  columnIndex,
  value,
  active,
  disabled,
  onActivate,
  onChange,
  onMove,
}: CsvCellProps) {
  const label = cellLabel(rowIndex, columnIndex);

  function handleActivate() {
    onActivate({ row: rowIndex, column: columnIndex });
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(rowIndex, columnIndex, event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    handleCellKeyDown(event, onMove);
  }

  return (
    <Box
      role="gridcell"
      aria-colindex={columnIndex + 2}
      position="absolute"
      top="0"
      left={`${CSV_GUTTER_WIDTH + columnIndex * CSV_COLUMN_WIDTH}px`}
      w={`${CSV_COLUMN_WIDTH}px`}
      h="100%"
      borderRightWidth="1px"
      borderBottomWidth="1px"
      borderColor="border.muted"
      boxSizing="border-box"
    >
      {active ? (
        <chakra.textarea
          aria-label={label}
          value={value}
          rows={1}
          disabled={disabled}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          h="100%"
          w="100%"
          minH="0"
          px="2"
          py="2"
          resize="none"
          overflow="hidden"
          whiteSpace="nowrap"
          bg="transparent"
          color="fg"
          fontFamily="mono"
          fontSize="sm"
          border="0"
          rounded="0"
        />
      ) : (
        <chakra.button
          type="button"
          aria-label={label}
          disabled={disabled}
          onClick={handleActivate}
          h="100%"
          w="100%"
          px="2"
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          textAlign="left"
          bg="transparent"
          color="fg"
          fontFamily="mono"
          fontSize="sm"
          cursor="text"
        >
          {value}
        </chakra.button>
      )}
    </Box>
  );
}

interface ColumnHeaderProps {
  columnIndex: number;
  disabled: boolean;
  canRemove: boolean;
  onRemove(index: number): void;
}

function ColumnHeader({
  columnIndex,
  disabled,
  canRemove,
  onRemove,
}: ColumnHeaderProps) {
  const label = columnLabel(columnIndex);

  function handleRemove() {
    onRemove(columnIndex);
  }

  return (
    <Flex
      role="columnheader"
      aria-colindex={columnIndex + 2}
      position="absolute"
      top="0"
      left={`${CSV_GUTTER_WIDTH + columnIndex * CSV_COLUMN_WIDTH}px`}
      align="center"
      justify="space-between"
      w={`${CSV_COLUMN_WIDTH}px`}
      h="100%"
      px="2"
      bg="bg.muted"
      borderRightWidth="1px"
      borderBottomWidth="1px"
      borderColor="border.muted"
      boxSizing="border-box"
    >
      <chakra.span fontSize="xs" color="fg.muted" fontFamily="mono">
        {label}
      </chakra.span>
      <IconButton
        aria-label={`Remove column ${label}`}
        variant="ghost"
        size="xs"
        tabIndex={-1}
        disabled={disabled || !canRemove}
        onClick={handleRemove}
      >
        <Trash2 aria-hidden="true" size={14} />
      </IconButton>
    </Flex>
  );
}

export function CsvGrid({
  rows,
  active,
  disabled = false,
  canRemoveRow,
  canRemoveColumn,
  onActiveChange,
  onCellChange,
  onRemoveRow,
  onRemoveColumn,
}: CsvGridProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ top: 0, left: 0 });
  const [viewport, setViewport] = useState({ width: 960, height: 640 });
  const rowCount = rows.length;
  const columnCount = rows[0]?.length ?? 0;
  const rowWindow = visibleRowRange(rowCount, scroll.top, viewport.height);
  const columnWindow = visibleColumnRange(
    columnCount,
    scroll.left,
    viewport.width,
  );
  const rowIndexes = indexesInRange(rowWindow.start, rowWindow.end, active.row);
  const columnIndexes = indexesInRange(
    columnWindow.start,
    columnWindow.end,
    active.column,
  );

  useEffect(() => {
    const element = scrollerRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    function measure() {
      if (!element) return;
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (width <= 0 || height <= 0) return;
      setViewport((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      );
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = scrollerRef.current;
    if (!element) return;
    const nextTop = scrollTopForRow(
      active.row,
      element.scrollTop,
      element.clientHeight,
    );
    const nextLeft = scrollLeftForColumn(
      active.column,
      element.scrollLeft,
      element.clientWidth,
    );
    if (nextTop !== element.scrollTop) element.scrollTop = nextTop;
    if (nextLeft !== element.scrollLeft) element.scrollLeft = nextLeft;
  }, [active]);

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const { scrollTop, scrollLeft } = event.currentTarget;
    setScroll((current) =>
      current.top === scrollTop && current.left === scrollLeft
        ? current
        : { top: scrollTop, left: scrollLeft },
    );
  }

  function handleMove(rowDelta: number, columnDelta: number) {
    const row = Math.min(rowCount - 1, Math.max(0, active.row + rowDelta));
    const column = Math.min(
      columnCount - 1,
      Math.max(0, active.column + columnDelta),
    );
    if (row === active.row && column === active.column) return;
    onActiveChange({ row, column });
  }

  return (
    <Box
      ref={scrollerRef}
      role="grid"
      aria-label="CSV spreadsheet"
      aria-rowcount={rowCount + 1}
      aria-colcount={columnCount + 1}
      aria-disabled={disabled || undefined}
      overflow="auto"
      h="640px"
      maxH="70vh"
      borderWidth="1px"
      borderColor="border.muted"
      rounded="lg"
      bg="bg.subtle"
      onScroll={handleScroll}
    >
      <Box
        role="rowgroup"
        position="relative"
        w={`${CSV_GUTTER_WIDTH + columnCount * CSV_COLUMN_WIDTH}px`}
        h={`${CSV_HEADER_HEIGHT + rowCount * CSV_ROW_HEIGHT}px`}
      >
        <Box
          position="sticky"
          top="0"
          zIndex="2"
          h={`${CSV_HEADER_HEIGHT}px`}
          bg="bg.muted"
        >
          <Box role="row" aria-rowindex={1} position="relative" h="100%">
            <Flex
              role="columnheader"
              aria-colindex={1}
              position="sticky"
              left="0"
              zIndex="1"
              w={`${CSV_GUTTER_WIDTH}px`}
              h="100%"
              bg="bg.muted"
              borderRightWidth="1px"
              borderBottomWidth="1px"
              borderColor="border.muted"
            />
            {columnIndexes.map((columnIndex) => (
              <ColumnHeader
                key={columnIndex}
                columnIndex={columnIndex}
                disabled={disabled}
                canRemove={canRemoveColumn}
                onRemove={onRemoveColumn}
              />
            ))}
          </Box>
        </Box>
        {rowIndexes.map((rowIndex) => (
          <CsvDataRow
            key={rowIndex}
            rowIndex={rowIndex}
            cells={rows[rowIndex] ?? []}
            activeColumn={rowIndex === active.row ? active.column : null}
            columnStart={columnWindow.start}
            columnEnd={columnWindow.end}
            disabled={disabled}
            canRemove={canRemoveRow}
            onActivate={onActiveChange}
            onChange={onCellChange}
            onMove={handleMove}
            onRemove={onRemoveRow}
          />
        ))}
      </Box>
    </Box>
  );
}
