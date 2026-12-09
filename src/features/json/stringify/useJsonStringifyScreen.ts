'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import type { CodeEditorHandle } from '@/components/editor/CodeEditor';
import type { SelectOption } from '@/components/form/SelectField';
import { toIndentUnit, type IndentOption } from '@/lib/indentation';
import { useLastValue } from '@/lib/useLastValue';
import { useLatestTask } from '@/lib/useLatestTask';
import { createTask } from '@/tasks/createTask';

import { toDiagnostic } from '../jsonShared';
import type {
  ConvertJsonStringifyRequest,
  JsonStringifyDirection,
} from './lib/convertJsonStringify';
import { JSON_STRINGIFY_SAMPLE } from './jsonStringifyShared';

export const directionOptions: SelectOption<JsonStringifyDirection>[] = [
  { value: 'to-json', label: 'To JSON' },
  { value: 'stringify', label: 'Stringify' },
];

const convertJsonStringifyTask = createTask('convertJsonStringify');

export function useJsonStringifyScreen() {
  const [input, setInput] = useState(JSON_STRINGIFY_SAMPLE);
  const [direction, setDirection] = useState<JsonStringifyDirection>('to-json');
  const [indent, setIndent] = useState<IndentOption>('2');
  const [request, setRequest] = useState<ConvertJsonStringifyRequest | null>(
    null,
  );
  const inputEditorRef = useRef<CodeEditorHandle>(null);

  const { outcome, isPending } = useLatestTask(
    convertJsonStringifyTask,
    request,
  );

  const result = outcome?.ok ? outcome.result : null;
  const taskError = outcome && !outcome.ok ? outcome.error : null;
  const convertError = result && !result.ok ? result.error : null;
  const freshOutput =
    request === null ? '' : result?.ok ? result.output : undefined;
  const output = useLastValue(freshOutput, '');

  const diagnostics = useMemo(
    () => (convertError ? [toDiagnostic(convertError, 'error')] : []),
    [convertError],
  );

  const handleDirectionChange = useCallback((next: JsonStringifyDirection) => {
    setDirection(next);
    setRequest(null);
  }, []);
  const handleRun = useCallback(() => {
    setRequest({ text: input, direction, indent: toIndentUnit(indent) });
  }, [input, direction, indent]);
  const handleClear = useCallback(() => {
    setInput('');
    setRequest(null);
  }, []);
  const handleGoToError = useCallback(() => {
    if (convertError) inputEditorRef.current?.focusAt(convertError.offset);
  }, [convertError]);

  return {
    input,
    setInput,
    direction,
    setDirection: handleDirectionChange,
    indent,
    setIndent,
    output,
    canRun: input.trim() !== '',
    convertError,
    taskError,
    isStale: convertError !== null && output !== '',
    isRunning: isPending,
    diagnostics,
    inputEditorRef,
    handleRun,
    handleClear,
    handleGoToError,
  };
}
