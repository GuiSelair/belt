'use client';

import { useCallback, useState } from 'react';

import type { SelectOption } from '@/components/form/SelectField';
import { useLastValue } from '@/lib/useLastValue';
import { useLatestTask } from '@/lib/useLatestTask';
import { createTask } from '@/tasks/createTask';

import type {
  FormatUnixTimestampRequest,
  FormatUnixTimestampSuccess,
  UnixTimestampUnit,
} from './lib/formatUnixTimestamp';
import { UNIX_TIMESTAMP_SAMPLE } from './unixTimestampShared';

export const unitOptions: SelectOption<UnixTimestampUnit>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'seconds', label: 'Seconds' },
  { value: 'milliseconds', label: 'Milliseconds' },
];

const formatUnixTimestampTask = createTask('formatUnixTimestamp');

export function useUnixTimestampScreen() {
  const [input, setInput] = useState(UNIX_TIMESTAMP_SAMPLE);
  const [unit, setUnit] = useState<UnixTimestampUnit>('auto');
  const [request, setRequest] = useState<FormatUnixTimestampRequest | null>(
    null,
  );

  const { outcome, isPending } = useLatestTask(
    formatUnixTimestampTask,
    request,
  );

  const result = outcome?.ok ? outcome.result : null;
  const taskError = outcome && !outcome.ok ? outcome.error : null;
  const formatError = result && !result.ok ? result.error : null;
  const freshResult: FormatUnixTimestampSuccess | null | undefined =
    request === null ? null : result?.ok ? result : undefined;
  const formatted = useLastValue(freshResult, null);

  const handleUnitChange = useCallback((next: UnixTimestampUnit) => {
    setUnit(next);
    setRequest(null);
  }, []);
  const handleRun = useCallback(() => {
    setRequest({
      text: input,
      unit,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  }, [input, unit]);
  const handleClear = useCallback(() => {
    setInput('');
    setRequest(null);
  }, []);

  return {
    input,
    setInput,
    unit,
    setUnit: handleUnitChange,
    formatted,
    canRun: input.trim() !== '',
    formatError,
    taskError,
    hasRun: request !== null,
    isStale: formatError !== null && formatted !== null,
    isRunning: isPending,
    handleRun,
    handleClear,
  };
}
