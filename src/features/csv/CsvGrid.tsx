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
  headerRow?: boolean;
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
  bodyStart: number;
  cells: string[];
  activeColumn: number | null;
  columnStart: number;
  columnEnd: number;
  headerRow: boolean;
  disabled: boolean;
  canRemove: boolean;
  onActivate(next: CellPosition): void;
  onChange(row: number, column: number, value: string): void;
  onMove(rowDelta: number, columnDelta: number): void;
  onTab(shift: boolean): boolean;
  onRemove(index: number): void;
}

function useEditorFocus() {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.focus();
    const length = element.value.length;
    element.setSelectionRange(length, length);
  }, []);

  return ref;
}

function FocusedTextarea({
  label,
  value,
  placeholder,
  disabled,
  onChange,
  onKeyDown,
  layout,
}: {
  label: string;
  value: string;
  placeholder?: string;
  disabled: boolean;
  onChange(event: ChangeEvent<HTMLTextAreaElement>): void;
  onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void;
  layout: 'cell' | 'header';
}) {
  const ref = useEditorFocus();
  const header = layout === 'header';

  return (
    <chakra.textarea
      ref={ref}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      rows={1}
      disabled={disabled}
      tabIndex={0}
      autoComplete="off"
      spellCheck={false}
      onChange={onChange}
      onKeyDown={onKeyDown}
      flex={header ? '1' : undefined}
      minW={header ? '0' : undefined}
      h="100%"
      w={header ? undefined : '100%'}
      minH="0"
      px={header ? '1' : '2'}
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
  );
}

function handleCellKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  onMove: CsvDataRowProps['onMove'],
  onTab: (shift: boolean) => boolean,
) {
  if (event.key === 'Tab') {
    if (onTab(event.shiftKey)) event.preventDefault();
    return;
  }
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
  bodyStart,
  cells,
  activeColumn,
  columnStart,
  columnEnd,
  headerRow,
  disabled,
  canRemove,
  onActivate,
  onChange,
  onMove,
  onTab,
  onRemove,
}: CsvDataRowProps) {
  const columns = indexesInRange(
    columnStart,
    Math.min(columnEnd, cells.length),
    activeColumn ?? -1,
  );
  const displayNumber = headerRow ? rowIndex : rowIndex + 1;
  const bodyIndex = rowIndex - bodyStart;

  function handleRemove() {
    onRemove(rowIndex);
  }

  return (
    <Box
      role="row"
      aria-rowindex={bodyIndex + 2}
      position="absolute"
      top={`${CSV_HEADER_HEIGHT + bodyIndex * CSV_ROW_HEIGHT}px`}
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
          {displayNumber}
        </chakra.span>
        <IconButton
          aria-label={`Remove row ${displayNumber}`}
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
          headerRow={headerRow}
          disabled={disabled}
          onActivate={onActivate}
          onChange={onChange}
          onMove={onMove}
          onTab={onTab}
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
  headerRow?: boolean;
  disabled: boolean;
  onActivate(next: CellPosition): void;
  onChange(row: number, column: number, value: string): void;
  onMove(rowDelta: number, columnDelta: number): void;
  onTab(shift: boolean): boolean;
}

function CsvCell({
  rowIndex,
  columnIndex,
  value,
  active,
  headerRow = false,
  disabled,
  onActivate,
  onChange,
  onMove,
  onTab,
}: CsvCellProps) {
  const label = cellLabel(rowIndex, columnIndex, headerRow);

  function handleActivate() {
    onActivate({ row: rowIndex, column: columnIndex });
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(rowIndex, columnIndex, event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    handleCellKeyDown(event, onMove, onTab);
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
        <FocusedTextarea
          label={label}
          value={value}
          disabled={disabled}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          layout="cell"
        />
      ) : (
        <chakra.button
          type="button"
          aria-label={label}
          tabIndex={-1}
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
  value: string;
  active: boolean;
  headerRow: boolean;
  disabled: boolean;
  canRemove: boolean;
  onActivate(next: CellPosition): void;
  onChange(row: number, column: number, value: string): void;
  onMove(rowDelta: number, columnDelta: number): void;
  onTab(shift: boolean): boolean;
  onRemove(index: number): void;
}

function ColumnHeader({
  columnIndex,
  value,
  active,
  headerRow,
  disabled,
  canRemove,
  onActivate,
  onChange,
  onMove,
  onTab,
  onRemove,
}: ColumnHeaderProps) {
  const letter = columnLabel(columnIndex);
  const headerLabel = cellLabel(0, columnIndex, true);

  function handleRemove() {
    onRemove(columnIndex);
  }

  function handleActivate() {
    onActivate({ row: 0, column: columnIndex });
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(0, columnIndex, event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    handleCellKeyDown(event, onMove, onTab);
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
      gap="1"
      w={`${CSV_COLUMN_WIDTH}px`}
      h="100%"
      px="2"
      bg="bg.muted"
      borderRightWidth="1px"
      borderBottomWidth="1px"
      borderColor="border.muted"
      boxSizing="border-box"
    >
      {headerRow && active ? (
        <FocusedTextarea
          label={headerLabel}
          value={value}
          placeholder={letter}
          disabled={disabled}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          layout="header"
        />
      ) : headerRow ? (
        <chakra.button
          type="button"
          aria-label={headerLabel}
          tabIndex={-1}
          disabled={disabled}
          onClick={handleActivate}
          flex="1"
          minW="0"
          h="100%"
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          textAlign="left"
          bg="transparent"
          color={value ? 'fg' : 'fg.muted'}
          fontFamily="mono"
          fontSize="sm"
          cursor="text"
        >
          {value || letter}
        </chakra.button>
      ) : (
        <chakra.span fontSize="xs" color="fg.muted" fontFamily="mono">
          {letter}
        </chakra.span>
      )}
      <IconButton
        aria-label={`Remove column ${letter}`}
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
  headerRow = false,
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
  const bodyStart = headerRow ? 1 : 0;
  const bodyCount = Math.max(0, rowCount - bodyStart);
  const rowWindow = visibleRowRange(bodyCount, scroll.top, viewport.height);
  const columnWindow = visibleColumnRange(
    columnCount,
    scroll.left,
    viewport.width,
  );
  const pinnedBody = active.row >= bodyStart ? active.row - bodyStart : -1;
  const rowIndexes = indexesInRange(
    rowWindow.start,
    rowWindow.end,
    pinnedBody,
  ).map((index) => index + bodyStart);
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
    if (active.row >= bodyStart) {
      const nextTop = scrollTopForRow(
        active.row - bodyStart,
        element.scrollTop,
        element.clientHeight,
      );
      if (nextTop !== element.scrollTop) element.scrollTop = nextTop;
    }
    const nextLeft = scrollLeftForColumn(
      active.column,
      element.scrollLeft,
      element.clientWidth,
    );
    if (nextLeft !== element.scrollLeft) element.scrollLeft = nextLeft;
  }, [active, bodyStart]);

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

  function handleTab(shift: boolean) {
    if (rowCount === 0 || columnCount === 0) return false;
    const lastColumn = columnCount - 1;
    const lastRow = rowCount - 1;

    if (!shift) {
      if (active.column < lastColumn) {
        onActiveChange({ row: active.row, column: active.column + 1 });
        return true;
      }
      if (active.row < lastRow) {
        onActiveChange({ row: active.row + 1, column: 0 });
        return true;
      }
      return false;
    }

    if (active.column > 0) {
      onActiveChange({ row: active.row, column: active.column - 1 });
      return true;
    }
    if (active.row > 0) {
      onActiveChange({ row: active.row - 1, column: lastColumn });
      return true;
    }
    return false;
  }

  return (
    <Box
      ref={scrollerRef}
      role="grid"
      aria-label="CSV spreadsheet"
      aria-rowcount={headerRow ? Math.max(rowCount, 1) : rowCount + 1}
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
        h={`${CSV_HEADER_HEIGHT + bodyCount * CSV_ROW_HEIGHT}px`}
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
                value={rows[0]?.[columnIndex] ?? ''}
                active={
                  headerRow && active.row === 0 && active.column === columnIndex
                }
                headerRow={headerRow}
                disabled={disabled}
                canRemove={canRemoveColumn}
                onActivate={onActiveChange}
                onChange={onCellChange}
                onMove={handleMove}
                onTab={handleTab}
                onRemove={onRemoveColumn}
              />
            ))}
          </Box>
        </Box>
        {rowIndexes.map((rowIndex) => (
          <CsvDataRow
            key={rowIndex}
            rowIndex={rowIndex}
            bodyStart={bodyStart}
            cells={rows[rowIndex] ?? []}
            activeColumn={rowIndex === active.row ? active.column : null}
            columnStart={columnWindow.start}
            columnEnd={columnWindow.end}
            headerRow={headerRow}
            disabled={disabled}
            canRemove={canRemoveRow}
            onActivate={onActiveChange}
            onChange={onCellChange}
            onMove={handleMove}
            onTab={handleTab}
            onRemove={onRemoveRow}
          />
        ))}
      </Box>
    </Box>
  );
}
