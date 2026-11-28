'use client';

import { Button, HStack, Spinner, Stack, Text } from '@chakra-ui/react';
import { Download, Eraser } from 'lucide-react';

import { CodeEditor } from '@/components/editor/CodeEditor';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { SyntaxErrorAlert } from '@/components/tool/SyntaxErrorAlert';
import { ToolPanels } from '@/components/tool/ToolPanels';

import { MermaidPreview } from './MermaidPreview';
import { useMermaidViewerScreen } from './useMermaidViewerScreen';

export function MermaidViewerScreen() {
  const {
    input,
    setInput,
    inputEditorRef,
    diagnostics,
    svg,
    syntaxError,
    failure,
    exportError,
    hasSvg,
    isStale,
    isRendering,
    handleClear,
    handleGoToError,
    handleDownloadSvg,
    handleDownloadPng,
  } = useMermaidViewerScreen();

  return (
    <Stack gap="6">
      {syntaxError?.position && (
        <SyntaxErrorAlert
          title="Invalid Mermaid"
          error={syntaxError.position}
          onGoToError={handleGoToError}
        />
      )}
      {syntaxError && !syntaxError.position && (
        <StatusMessage tone="error" title="Invalid Mermaid">
          {syntaxError.message}
        </StatusMessage>
      )}
      {failure && (
        <StatusMessage tone="error" title="Rendering failed">
          {failure}
        </StatusMessage>
      )}
      {exportError && (
        <StatusMessage tone="error" title="Export failed">
          {exportError}
        </StatusMessage>
      )}

      <ToolPanels>
        <EditorPanel
          title="Mermaid code"
          actions={
            <>
              <Button size="sm" variant="ghost" onClick={handleClear}>
                <Eraser aria-hidden="true" />
                Clear
              </Button>
              <CopyButton value={input} />
            </>
          }
        >
          <CodeEditor
            ref={inputEditorRef}
            label="Mermaid code"
            language="text"
            value={input}
            onChange={setInput}
            diagnostics={diagnostics}
            placeholder="Paste or write a Mermaid diagram here…"
          />
        </EditorPanel>
        <EditorPanel
          title="Preview"
          isStale={isStale}
          actions={
            <>
              <HStack gap="2" aria-live="polite">
                {isRendering && (
                  <>
                    <Spinner size="xs" color="fg.muted" />
                    <Text fontSize="sm" color="fg.muted">
                      Rendering…
                    </Text>
                  </>
                )}
              </HStack>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadSvg}
                disabled={!hasSvg}
              >
                <Download aria-hidden="true" />
                SVG
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadPng}
                disabled={!hasSvg}
              >
                <Download aria-hidden="true" />
                PNG
              </Button>
            </>
          }
        >
          <MermaidPreview svg={svg} />
        </EditorPanel>
      </ToolPanels>
    </Stack>
  );
}
