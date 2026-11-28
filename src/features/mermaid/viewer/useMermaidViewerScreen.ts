'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import type {
  CodeEditorHandle,
  EditorDiagnostic,
} from '@/components/editor/CodeEditor';

import { SHARE_CODE_PARAM, decodeShareCode } from '../lib/shareCode';
import {
  downloadBlob,
  readSvgSize,
  svgToBlob,
  svgToPng,
  withPixelSize,
} from './lib/exportSvg';
import type { MermaidSyntaxError } from './lib/mermaidError';
import { renderMermaid } from './lib/renderMermaid';
import { MERMAID_SAMPLE } from './mermaidViewerShared';

const RENDER_DELAY_MS = 300;
const NO_DIAGNOSTICS: EditorDiagnostic[] = [];

interface RenderState {
  code: string | null;
  svg: string;
  syntaxError: MermaidSyntaxError | null;
  failure: string | null;
}

const INITIAL_RENDER: RenderState = {
  code: null,
  svg: '',
  syntaxError: null,
  failure: null,
};

function readFailure(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not render diagram';
}

export function useMermaidViewerScreen() {
  const searchParams = useSearchParams();
  const [input, setInput] = useState(
    () => decodeShareCode(searchParams.get(SHARE_CODE_PARAM)) ?? MERMAID_SAMPLE,
  );
  const [rendered, setRendered] = useState<RenderState>(INITIAL_RENDER);
  const [exportError, setExportError] = useState<string | null>(null);
  const inputEditorRef = useRef<CodeEditorHandle>(null);

  const hasInput = input.trim() !== '';

  useEffect(() => {
    if (!hasInput) return;

    let isCurrent = true;
    const timer = window.setTimeout(() => {
      renderMermaid(input).then(
        (result) => {
          if (!isCurrent) return;
          setRendered((previous) =>
            result.ok
              ? {
                  code: input,
                  svg: result.svg,
                  syntaxError: null,
                  failure: null,
                }
              : {
                  ...previous,
                  code: input,
                  syntaxError: result.error,
                  failure: null,
                },
          );
        },
        (error: unknown) => {
          if (!isCurrent) return;
          setRendered((previous) => ({
            ...previous,
            code: input,
            syntaxError: null,
            failure: readFailure(error),
          }));
        },
      );
    }, RENDER_DELAY_MS);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [input, hasInput]);

  const svg = hasInput ? rendered.svg : '';
  const syntaxError = hasInput ? rendered.syntaxError : null;
  const failure = hasInput ? rendered.failure : null;

  const displaySvg = useMemo(
    () => (svg ? withPixelSize(svg, readSvgSize(svg)) : ''),
    [svg],
  );

  const diagnostics = useMemo<EditorDiagnostic[]>(() => {
    const position = syntaxError?.position;
    if (!position) return NO_DIAGNOSTICS;
    return [
      {
        from: position.offset,
        to: position.offset + 1,
        severity: 'error',
        message: syntaxError.message,
      },
    ];
  }, [syntaxError]);

  const handleClear = useCallback(() => {
    setInput('');
    setRendered(INITIAL_RENDER);
    setExportError(null);
  }, []);

  const handleGoToError = useCallback(() => {
    const position = syntaxError?.position;
    if (position) inputEditorRef.current?.focusAt(position.offset);
  }, [syntaxError]);

  const handleDownloadSvg = useCallback(() => {
    downloadBlob(svgToBlob(svg), 'diagram.svg');
  }, [svg]);

  const handleDownloadPng = useCallback(async () => {
    setExportError(null);
    try {
      downloadBlob(await svgToPng(svg), 'diagram.png');
    } catch (error) {
      setExportError(readFailure(error));
    }
  }, [svg]);

  return {
    input,
    setInput,
    inputEditorRef,
    diagnostics,
    svg: displaySvg,
    syntaxError,
    failure,
    exportError,
    hasSvg: svg !== '',
    isStale: syntaxError !== null && svg !== '',
    isRendering: hasInput && rendered.code !== input,
    handleClear,
    handleGoToError,
    handleDownloadSvg,
    handleDownloadPng,
  };
}
