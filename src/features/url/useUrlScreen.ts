'use client';

import { useCallback, useState } from 'react';

import { trackToolRun } from '@/lib/analytics';
import { useLatestTask } from '@/lib/useLatestTask';
import { createTask } from '@/tasks/createTask';

import type { ConvertUrlRequest } from './lib/convertUrl';
import {
  applyQuery,
  parseQuery,
  type QueryArrayStyle,
  type QueryParam,
} from './lib/queryString';
import { URL_SAMPLE } from './urlShared';

const convertUrlTask = createTask('convertUrl');

function createId() {
  return crypto.randomUUID();
}

function createParam(): QueryParam {
  return { id: createId(), key: '', values: [''], style: 'repeat' };
}

export function useUrlScreen() {
  const [text, setText] = useState(URL_SAMPLE);
  const [params, setParams] = useState(() => parseQuery(URL_SAMPLE));
  const [queryError, setQueryError] = useState<string | null>(null);
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [request, setRequest] = useState<ConvertUrlRequest | null>(null);
  const [seenRequest, setSeenRequest] = useState<ConvertUrlRequest | null>(
    null,
  );

  const { outcome, isPending } = useLatestTask(convertUrlTask, request);

  if (request && request !== seenRequest && !isPending && outcome) {
    setSeenRequest(request);
    if (outcome.ok && outcome.result.ok) {
      setText(outcome.result.output);
      setParams(parseQuery(outcome.result.output));
      setQueryError(null);
    }
  }

  const replaceParams = useCallback(
    (next: QueryParam[]) => {
      const applied = applyQuery(text, next);
      setParams(next);
      setText(applied.text);
      setQueryError(applied.ok ? null : applied.error.message);
      setRequest(null);
    },
    [text],
  );

  const handleTextChange = useCallback((next: string) => {
    setText(next);
    setParams(parseQuery(next));
    setQueryError(null);
    setRequest(null);
  }, []);

  const handleEncode = useCallback(() => {
    setRequest({ text, direction: 'encode' });
  }, [text]);

  const handleDecode = useCallback(() => {
    trackToolRun('Decode');
    setRequest({ text, direction: 'decode' });
  }, [text]);

  const handleClear = useCallback(() => {
    setText('');
    setParams([]);
    setQueryError(null);
    setRequest(null);
  }, []);

  const handleToggleReferences = useCallback(() => {
    setReferencesOpen((open) => !open);
  }, []);

  const handleAddParam = useCallback(() => {
    replaceParams([...params, createParam()]);
  }, [params, replaceParams]);

  const handleRemoveParam = useCallback(
    (id: string) => {
      replaceParams(params.filter((entry) => entry.id !== id));
    },
    [params, replaceParams],
  );

  const handleKeyChange = useCallback(
    (id: string, key: string) => {
      replaceParams(
        params.map((entry) => (entry.id === id ? { ...entry, key } : entry)),
      );
    },
    [params, replaceParams],
  );

  const handleValueChange = useCallback(
    (id: string, index: number, value: string) => {
      replaceParams(
        params.map((entry) => {
          if (entry.id !== id) return entry;
          return {
            ...entry,
            values: entry.values.map((current, valueIndex) =>
              valueIndex === index ? value : current,
            ),
          };
        }),
      );
    },
    [params, replaceParams],
  );

  const handleStyleChange = useCallback(
    (id: string, style: QueryArrayStyle) => {
      replaceParams(
        params.map((entry) => (entry.id === id ? { ...entry, style } : entry)),
      );
    },
    [params, replaceParams],
  );

  const handleAddValue = useCallback(
    (id: string) => {
      replaceParams(
        params.map((entry) =>
          entry.id === id ? { ...entry, values: [...entry.values, ''] } : entry,
        ),
      );
    },
    [params, replaceParams],
  );

  const convertError =
    !isPending && outcome?.ok && !outcome.result.ok
      ? outcome.result.error
      : null;
  const taskError = !isPending && outcome && !outcome.ok ? outcome.error : null;

  return {
    text,
    params,
    queryError,
    convertError,
    taskError,
    referencesOpen,
    canRun: text.trim() !== '',
    isEncoding: isPending && request?.direction === 'encode',
    isDecoding: isPending && request?.direction === 'decode',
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
  };
}
