'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { SelectOption } from '@/components/form/SelectField';
import { trackToolRun } from '@/lib/analytics';
import { useLatestTask, type TaskOutcome } from '@/lib/useLatestTask';

import { parseCsvTask, serializeCsvTask } from './csvTasks';
import { downloadCsv } from './downloadCsv';
import type { SerializeCsvResult } from './lib/csvDocument';
import {
  addColumn,
  addRow,
  clampCell,
  createSheet,
  csvFileName,
  DEFAULT_CSV_FILE_NAME,
  removeColumn,
  removeRow,
  updateCell,
  type CellPosition,
} from './lib/sheet';

export const separatorOptions: SelectOption<string>[] = [
  { value: ',', label: 'Comma (,)' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe (|)' },
];

interface ImportJob {
  payload: { text: string; separator: string };
  fileName: string;
}

interface ExportJob {
  payload: { rows: string[][]; separator: string };
  fileName: string;
}

function failureMessage<Result extends { ok: boolean; error?: string }>(
  outcome: TaskOutcome<Result>,
) {
  if (!outcome.ok) return outcome.error;
  if (!outcome.result.ok)
    return outcome.result.error ?? 'Something went wrong.';
  return null;
}

export function useCsvEditorScreen() {
  const [rows, setRows] = useState(createSheet);
  const [separator, setSeparator] = useState(',');
  const [headerRow, setHeaderRow] = useState(false);
  const [fileName, setFileName] = useState(DEFAULT_CSV_FILE_NAME);
  const [active, setActive] = useState<CellPosition>({ row: 0, column: 0 });
  const [importJob, setImportJob] = useState<ImportJob | null>(null);
  const [seenImport, setSeenImport] = useState<ImportJob | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [exportJob, setExportJob] = useState<ExportJob | null>(null);
  const readGeneration = useRef(0);
  const downloadedJob = useRef<ExportJob | null>(null);

  const { outcome: importOutcome, isPending: isImportPending } = useLatestTask(
    parseCsvTask,
    importJob?.payload ?? null,
  );
  const { outcome: exportOutcome, isPending: isExportPending } = useLatestTask(
    serializeCsvTask,
    exportJob?.payload ?? null,
  );

  const rowCount = rows.length;
  const columnCount = rows[0]?.length ?? 0;

  useEffect(() => {
    if (!exportJob || isExportPending || !exportOutcome?.ok) return;
    if (!exportOutcome.result.ok) return;
    if (downloadedJob.current === exportJob) return;
    downloadedJob.current = exportJob;
    const result = exportOutcome.result as SerializeCsvResult & { ok: true };
    downloadCsv(result.csv, exportJob.fileName);
  }, [exportJob, isExportPending, exportOutcome]);

  const handleSeparatorChange = useCallback((next: string) => {
    setSeparator(next);
  }, []);

  const handleHeaderRowChange = useCallback((next: boolean) => {
    setHeaderRow(next);
  }, []);

  const handleFileNameChange = useCallback((next: string) => {
    setFileName(next);
  }, []);

  const handleActiveChange = useCallback((next: CellPosition) => {
    setActive(next);
  }, []);

  const handleCellChange = useCallback(
    (row: number, column: number, value: string) => {
      setRows((current) => updateCell(current, row, column, value));
    },
    [],
  );

  const handleAddRow = useCallback(() => {
    setRows((current) => addRow(current));
  }, []);

  const handleAddColumn = useCallback(() => {
    setRows((current) => addColumn(current));
  }, []);

  const handleRemoveRow = useCallback(
    (index: number) => {
      setRows((current) => {
        if (headerRow && index === 0) return current;
        return removeRow(current, index);
      });
    },
    [headerRow],
  );

  const handleRemoveColumn = useCallback((index: number) => {
    setRows((current) => removeColumn(current, index));
  }, []);

  const handleRemoveActiveRow = useCallback(() => {
    setRows((current) => {
      if (headerRow && active.row === 0) return current;
      return removeRow(current, active.row);
    });
  }, [active.row, headerRow]);

  const handleRemoveActiveColumn = useCallback(() => {
    setRows((current) => removeColumn(current, active.column));
  }, [active.column]);

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      trackToolRun('Import');
      const generation = ++readGeneration.current;
      const nextName = csvFileName(file.name);
      setImportError(null);
      setIsReadingFile(true);
      void file.text().then(
        (text) => {
          if (generation !== readGeneration.current) return;
          setIsReadingFile(false);
          setImportJob({
            payload: { text, separator },
            fileName: nextName,
          });
        },
        (error: unknown) => {
          if (generation !== readGeneration.current) return;
          setIsReadingFile(false);
          setImportError(
            error instanceof Error
              ? error.message
              : 'Could not read this file.',
          );
        },
      );
    },
    [separator],
  );

  const handleExport = useCallback(() => {
    trackToolRun('Export');
    setExportJob({
      payload: { rows, separator },
      fileName: csvFileName(fileName),
    });
  }, [rows, separator, fileName]);

  const handleClear = useCallback(() => {
    readGeneration.current += 1;
    setIsReadingFile(false);
    setRows(createSheet());
    setHeaderRow(false);
    setImportJob(null);
    setSeenImport(null);
    setImportError(null);
    setExportJob(null);
    setFileName(DEFAULT_CSV_FILE_NAME);
    setActive({ row: 0, column: 0 });
  }, []);

  const nextActive = clampCell(active, rowCount, columnCount);
  if (nextActive.row !== active.row || nextActive.column !== active.column) {
    setActive(nextActive);
  }

  if (
    importJob &&
    importJob !== seenImport &&
    !isImportPending &&
    importOutcome
  ) {
    setSeenImport(importJob);
    if (!importOutcome.ok) {
      setImportError(importOutcome.error);
    } else if (!importOutcome.result.ok) {
      setImportError(importOutcome.result.error);
    } else {
      setRows(importOutcome.result.rows);
      setFileName(importJob.fileName);
      setActive({ row: 0, column: 0 });
      setImportError(null);
    }
  }

  const exportError =
    exportJob && !isExportPending && exportOutcome
      ? failureMessage(exportOutcome as TaskOutcome<SerializeCsvResult>)
      : null;

  return {
    rows,
    separator,
    separatorOptions,
    headerRow,
    fileName,
    active,
    importError,
    exportError,
    isImporting: isReadingFile || isImportPending,
    isExporting: isExportPending,
    canRemoveRow: rowCount > 1,
    canRemoveActiveRow: headerRow
      ? active.row > 0 && rowCount > 1
      : rowCount > 1,
    canRemoveColumn: columnCount > 1,
    handleSeparatorChange,
    handleHeaderRowChange,
    handleFileNameChange,
    handleActiveChange,
    handleCellChange,
    handleAddRow,
    handleAddColumn,
    handleRemoveRow,
    handleRemoveColumn,
    handleRemoveActiveRow,
    handleRemoveActiveColumn,
    handleFileChange,
    handleExport,
    handleClear,
  };
}
