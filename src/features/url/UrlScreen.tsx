'use client';

import { Button, HStack, Stack } from '@chakra-ui/react';
import { Play } from 'lucide-react';

import { FormSection } from '@/components/form/FormSection';
import { TextField } from '@/components/form/TextField';
import { CopyButton } from '@/components/tool/CopyButton';
import { InputActions } from '@/components/tool/InputActions';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { ToolPanels } from '@/components/tool/ToolPanels';

import { QueryEditor } from './components/QueryEditor';
import { UrlPreview } from './components/UrlPreview';
import { useUrlScreen } from './useUrlScreen';

export function UrlScreen() {
  const {
    text,
    params,
    style,
    queryError,
    convertError,
    taskError,
    canRun,
    isEncoding,
    isDecoding,
    handleTextChange,
    handleEncode,
    handleDecode,
    handleClear,
    handleAddParam,
    handleRemoveParam,
    handleKeyChange,
    handleValueChange,
    handleStyleChange,
    handleAddValue,
  } = useUrlScreen();

  return (
    <Stack gap="6">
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

      <ToolPanels>
        <FormSection legend="URL">
          <TextField
            label="URL"
            value={text}
            onChange={handleTextChange}
            placeholder="https://example.com/search"
          />
          <HStack gap="2" wrap="wrap">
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
            <CopyButton value={text} />
          </HStack>
          <UrlPreview value={text} />
        </FormSection>

        <FormSection legend="Query string">
          <QueryEditor
            params={params}
            style={style}
            onStyleChange={handleStyleChange}
            onAdd={handleAddParam}
            onAddValue={handleAddValue}
            onKeyChange={handleKeyChange}
            onValueChange={handleValueChange}
            onRemove={handleRemoveParam}
          />
        </FormSection>
      </ToolPanels>
    </Stack>
  );
}
