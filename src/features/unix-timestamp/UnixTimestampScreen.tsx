'use client';

import { Stack } from '@chakra-ui/react';

import { SegmentedField } from '@/components/form/SegmentedField';
import { TextField } from '@/components/form/TextField';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { InputActions } from '@/components/tool/InputActions';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { ToolPanels } from '@/components/tool/ToolPanels';
import { ToolToolbar } from '@/components/tool/ToolToolbar';

import { UnixTimestampList } from './UnixTimestampList';
import { unitOptions, useUnixTimestampScreen } from './useUnixTimestampScreen';

export function UnixTimestampScreen() {
  const {
    input,
    setInput,
    unit,
    setUnit,
    formatted,
    canRun,
    formatError,
    taskError,
    hasRun,
    isStale,
    isRunning,
    handleRun,
    handleClear,
  } = useUnixTimestampScreen();

  return (
    <Stack gap="6">
      <ToolToolbar label="UNIX timestamp options">
        <SegmentedField
          label="Unit"
          value={unit}
          options={unitOptions}
          onChange={setUnit}
        />
      </ToolToolbar>

      <ToolPanels>
        <EditorPanel
          title="Timestamp"
          actions={
            <InputActions
              runLabel="Show date"
              canRun={canRun}
              onRun={handleRun}
              onClear={handleClear}
              isRunning={isRunning}
              runningLabel="Reading date…"
            />
          }
        >
          <TextField
            label="UNIX timestamp"
            value={input}
            onChange={setInput}
            placeholder="Paste a UNIX timestamp…"
          />
        </EditorPanel>
        <EditorPanel
          title="Date and time"
          isStale={isStale}
          actions={<CopyButton value={formatted?.utcIso ?? ''} />}
        >
          {!hasRun && (
            <StatusMessage tone="info" title="Ready to read">
              Paste a UNIX timestamp and click Show date.
            </StatusMessage>
          )}
          {taskError && (
            <StatusMessage tone="error" title="Could not read the timestamp">
              {taskError}
            </StatusMessage>
          )}
          {formatError && (
            <StatusMessage tone="error" title="Invalid timestamp">
              {formatError.message}
            </StatusMessage>
          )}
          {formatted && <UnixTimestampList result={formatted} />}
        </EditorPanel>
      </ToolPanels>
    </Stack>
  );
}
