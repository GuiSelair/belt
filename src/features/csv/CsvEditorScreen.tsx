'use client';

import { useRef } from 'react';

import { Box, Button, HStack, Stack, Text, chakra } from '@chakra-ui/react';
import { Download, Eraser, Plus, Trash2, Upload } from 'lucide-react';

import { SelectField } from '@/components/form/SelectField';
import { SwitchField } from '@/components/form/SwitchField';
import { TextField } from '@/components/form/TextField';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { ToolToolbar } from '@/components/tool/ToolToolbar';

import { CsvGrid } from './CsvGrid';
import { columnLabel, sheetSummary } from './lib/sheet';
import { useCsvEditorScreen } from './useCsvEditorScreen';

export function CsvEditorScreen() {
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    rows,
    separator,
    separatorOptions,
    headerRow,
    fileName,
    active,
    importError,
    exportError,
    isImporting,
    isExporting,
    canRemoveRow,
    canRemoveActiveRow,
    canRemoveColumn,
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
  } = useCsvEditorScreen();

  function handleBrowse() {
    fileRef.current?.click();
  }

  const columnCount = rows[0]?.length ?? 0;
  const removeRowName =
    headerRow && active.row === 0
      ? 'Remove row'
      : `Remove row ${headerRow ? active.row : active.row + 1}`;
  const summary = `${sheetSummary(rows.length, columnCount, headerRow)}. ${
    headerRow
      ? 'The first row is the header, and the separator applies to import and export.'
      : 'The separator applies to import and export.'
  }`;

  return (
    <Stack gap="6">
      <ToolToolbar label="CSV options">
        <SelectField
          label="Separator"
          value={separator}
          options={separatorOptions}
          onChange={handleSeparatorChange}
          width="44"
          disabled={isImporting}
        />
        <Box w="64">
          <TextField
            label="File name"
            value={fileName}
            onChange={handleFileNameChange}
          />
        </Box>
        <SwitchField
          label="First row is a header"
          checked={headerRow}
          onChange={handleHeaderRowChange}
          disabled={isImporting}
        />
      </ToolToolbar>

      <HStack gap="2" wrap="wrap">
        <chakra.input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv,text/plain,text/tab-separated-values"
          aria-label="CSV file"
          tabIndex={-1}
          onChange={handleFileChange}
          position="fixed"
          top="0"
          left="0"
          w="1px"
          h="1px"
          opacity="0"
        />
        <Button
          size="sm"
          onClick={handleBrowse}
          loading={isImporting}
          loadingText="Importing…"
          disabled={isExporting}
        >
          <Upload aria-hidden="true" />
          Import
        </Button>
        <Button
          size="sm"
          colorPalette="accent"
          onClick={handleExport}
          loading={isExporting}
          loadingText="Exporting…"
          disabled={isImporting}
        >
          <Download aria-hidden="true" />
          Export
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleAddRow}
          disabled={isImporting}
        >
          <Plus aria-hidden="true" />
          Add row
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleAddColumn}
          disabled={isImporting}
        >
          <Plus aria-hidden="true" />
          Add column
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleRemoveActiveRow}
          disabled={isImporting || !canRemoveActiveRow}
        >
          <Trash2 aria-hidden="true" />
          {removeRowName}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleRemoveActiveColumn}
          disabled={isImporting || !canRemoveColumn}
        >
          <Trash2 aria-hidden="true" />
          {`Remove column ${columnLabel(active.column)}`}
        </Button>
        <Button size="sm" variant="ghost" onClick={handleClear}>
          <Eraser aria-hidden="true" />
          Clear
        </Button>
      </HStack>

      {importError && (
        <StatusMessage tone="error" title="Could not import this file">
          {importError}
        </StatusMessage>
      )}
      {exportError && (
        <StatusMessage tone="error" title="Could not export">
          {exportError}
        </StatusMessage>
      )}

      <Text color="fg.muted" fontSize="sm">
        {summary}
      </Text>

      <CsvGrid
        rows={rows}
        active={active}
        headerRow={headerRow}
        disabled={isImporting}
        canRemoveRow={canRemoveRow}
        canRemoveColumn={canRemoveColumn}
        onActiveChange={handleActiveChange}
        onCellChange={handleCellChange}
        onRemoveRow={handleRemoveRow}
        onRemoveColumn={handleRemoveColumn}
      />
    </Stack>
  );
}
