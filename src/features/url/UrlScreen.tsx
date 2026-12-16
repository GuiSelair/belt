'use client';

import { Button, Stack } from '@chakra-ui/react';
import { Play } from 'lucide-react';

import { TextField } from '@/components/form/TextField';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { InputActions } from '@/components/tool/InputActions';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { ToolToolbar } from '@/components/tool/ToolToolbar';

import { QueryEditor } from './components/QueryEditor';
import { ReferencesButton } from './components/ReferencesButton';
import { useUrlScreen } from './useUrlScreen';

export function UrlScreen() {
  const {
    text,
    params,
    queryError,
    convertError,
    taskError,
    referencesOpen,
    canRun,
    isEncoding,
    isDecoding,
    handleTextChange,
    handleEncode,
    handleDecode,
    handleClear,
    handleToggleReferences,
    handleAddParam,
    handleRemoveParam,
    handleKeyChange,
    handleValueChange,
    handleStyleChange,
    handleAddValue,
  } = useUrlScreen();

  return (
    <Stack gap="6">
      <ToolToolbar label="URL actions">
        <ReferencesButton
          open={referencesOpen}
          onToggle={handleToggleReferences}
        />
        <CopyButton value={text} />
      </ToolToolbar>

      {convertError && (
        <StatusMessage tone="error" title="Could not convert">
          {convertError.message}
        </StatusMessage>
      )}
      {taskError && (
        <StatusMessage tone="error" title="Conversion failed">
          {taskError}
        </StatusMessage>
      )}
      {queryError && (
        <StatusMessage tone="error" title="Could not update the query">
          {queryError}
        </StatusMessage>
      )}

      <EditorPanel
        title="URL"
        actions={
          <>
            <InputActions
              runLabel="Encode"
              canRun={canRun}
              onRun={handleEncode}
              onClear={handleClear}
              isRunning={isEncoding}
              runningLabel="Encoding…"
            />
            <Button
              size="sm"
              colorPalette="accent"
              onClick={handleDecode}
              disabled={!canRun}
              loading={isDecoding}
              loadingText="Decoding…"
            >
              <Play aria-hidden="true" />
              Decode
            </Button>
          </>
        }
      >
        <TextField
          label="URL"
          value={text}
          onChange={handleTextChange}
          placeholder="https://example.com/search?q=belt"
        />
      </EditorPanel>

      <EditorPanel title="Query string">
        <QueryEditor
          params={params}
          onAdd={handleAddParam}
          onAddValue={handleAddValue}
          onKeyChange={handleKeyChange}
          onValueChange={handleValueChange}
          onStyleChange={handleStyleChange}
          onRemove={handleRemoveParam}
        />
      </EditorPanel>
    </Stack>
  );
}
