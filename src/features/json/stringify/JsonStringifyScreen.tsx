'use client';

import { Stack } from '@chakra-ui/react';

import { CodeEditor } from '@/components/editor/CodeEditor';
import { SegmentedField } from '@/components/form/SegmentedField';
import { SelectField } from '@/components/form/SelectField';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { InputActions } from '@/components/tool/InputActions';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { SyntaxErrorAlert } from '@/components/tool/SyntaxErrorAlert';
import { ToolPanels } from '@/components/tool/ToolPanels';
import { ToolToolbar } from '@/components/tool/ToolToolbar';
import { indentOptions } from '@/lib/indentation';

import {
  directionOptions,
  useJsonStringifyScreen,
} from './useJsonStringifyScreen';

const labelsByDirection = {
  'to-json': {
    inputTitle: 'JSON.stringify input',
    inputLabel: 'JSON.stringify string',
    inputPlaceholder: 'Paste a JSON.stringify string here…',
    outputTitle: 'JSON output',
    outputLabel: 'Formatted JSON output',
    runLabel: 'To JSON',
    runningLabel: 'Converting…',
  },
  stringify: {
    inputTitle: 'JSON input',
    inputLabel: 'JSON input',
    inputPlaceholder: 'Paste or type JSON here…',
    outputTitle: 'JSON.stringify output',
    outputLabel: 'JSON.stringify output',
    runLabel: 'Stringify',
    runningLabel: 'Stringifying…',
  },
} as const;

export function JsonStringifyScreen() {
  const {
    input,
    setInput,
    direction,
    setDirection,
    indent,
    setIndent,
    output,
    canRun,
    convertError,
    taskError,
    isStale,
    isRunning,
    diagnostics,
    inputEditorRef,
    handleRun,
    handleClear,
    handleGoToError,
  } = useJsonStringifyScreen();

  const labels = labelsByDirection[direction];

  return (
    <Stack gap="6">
      <ToolToolbar label="Conversion options">
        <SegmentedField
          label="Direction"
          value={direction}
          options={directionOptions}
          onChange={setDirection}
        />
        {direction === 'to-json' && (
          <SelectField
            label="Indentation"
            value={indent}
            options={indentOptions}
            onChange={setIndent}
          />
        )}
      </ToolToolbar>

      {convertError && (
        <SyntaxErrorAlert
          title="Could not convert"
          error={convertError}
          onGoToError={handleGoToError}
        />
      )}
      {taskError && (
        <StatusMessage tone="error" title="Conversion failed">
          {taskError}
        </StatusMessage>
      )}

      <ToolPanels>
        <EditorPanel
          title={labels.inputTitle}
          actions={
            <InputActions
              runLabel={labels.runLabel}
              canRun={canRun}
              onRun={handleRun}
              onClear={handleClear}
              isRunning={isRunning}
              runningLabel={labels.runningLabel}
            />
          }
        >
          <CodeEditor
            ref={inputEditorRef}
            label={labels.inputLabel}
            language="json"
            value={input}
            onChange={setInput}
            diagnostics={diagnostics}
            placeholder={labels.inputPlaceholder}
          />
        </EditorPanel>
        <EditorPanel
          title={labels.outputTitle}
          isStale={isStale}
          actions={<CopyButton value={output} />}
        >
          <CodeEditor
            label={labels.outputLabel}
            language="json"
            value={output}
            readOnly
          />
        </EditorPanel>
      </ToolPanels>
    </Stack>
  );
}
