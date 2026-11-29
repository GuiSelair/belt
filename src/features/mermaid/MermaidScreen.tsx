'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import '@xyflow/react/dist/style.css';

import {
  Box,
  Button,
  HStack,
  List,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeTypes,
} from '@xyflow/react';
import { Download, Eraser } from 'lucide-react';

import { CodeEditor } from '@/components/editor/CodeEditor';
import { SegmentedField } from '@/components/form/SegmentedField';
import type { SelectOption } from '@/components/form/SelectField';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { SyntaxErrorAlert } from '@/components/tool/SyntaxErrorAlert';
import { ToolPanels } from '@/components/tool/ToolPanels';

import { ExpandableSurface } from './ExpandableSurface';
import { CanvasPanel } from './editor/CanvasPanel';
import { LayoutToolbar } from './editor/LayoutToolbar';
import { ShapeNode } from './editor/nodes/ShapeNode';
import { parseFlowchart } from './editor/lib/parseFlowchart';
import { FLOW_SAMPLE } from './editor/mermaidEditorShared';
import { useFlowCanvas } from './editor/useMermaidFlowEditorScreen';
import { MermaidPreview } from './viewer/MermaidPreview';
import { useMermaidViewerScreen } from './viewer/useMermaidViewerScreen';

type EditorMode = 'code' | 'canvas';

const editorModes: SelectOption<EditorMode>[] = [
  { value: 'code', label: 'Code' },
  { value: 'canvas', label: 'Canvas' },
];

const nodeTypes: NodeTypes = { shape: ShapeNode };
const DELETE_KEYS = ['Backspace', 'Delete'];
const FIT_VIEW_OPTIONS = { padding: 0.2 };
const NO_WARNINGS: string[] = [];

const canvasTheme = {
  '--xy-background-color': 'var(--chakra-colors-bg-subtle)',
  '--xy-background-pattern-color': 'var(--chakra-colors-navy-700)',
  '--xy-controls-button-background-color': 'var(--chakra-colors-navy-900)',
  '--xy-controls-button-background-color-hover':
    'var(--chakra-colors-navy-700)',
  '--xy-controls-button-color': 'var(--chakra-colors-navy-200)',
  '--xy-controls-button-border-color': 'var(--chakra-colors-navy-700)',
  '--xy-handle-background-color': 'var(--chakra-colors-navy-300)',
  '--xy-handle-border-color': 'var(--chakra-colors-navy-950)',
  '--xy-edge-stroke-selected': 'var(--chakra-colors-brand-green)',
  '--xy-connectionline-stroke': 'var(--chakra-colors-brand-green)',
};

function MermaidWorkspace() {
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
    handleClear: clearCode,
    handleGoToError,
    handleDownloadSvg,
    handleDownloadPng,
  } = useMermaidViewerScreen();
  const canvasCode = useRef<string | null>(null);
  const [mode, setMode] = useState<EditorMode>('code');
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [canvasWarnings, setCanvasWarnings] = useState(NO_WARNINGS);
  const [expanded, setExpanded] = useState(false);
  const { fitView } = useReactFlow();

  const handleCanvasCode = useCallback(
    (code: string) => {
      canvasCode.current = code;
      setInput(code);
    },
    [setInput],
  );
  const {
    canvasRef,
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    direction,
    selectedNode,
    selectedEdge,
    hasSelection,
    hasElements,
    loadGraph,
    handleAddNode,
    handleDirectionChange,
    handleAutoLayout,
    handleDeleteSelection,
    handleClearCanvas,
    handleNodeLabelChange,
    handleNodeShapeChange,
    handleEdgeLabelChange,
    handleEdgeStyleChange,
  } = useFlowCanvas(handleCanvasCode);

  const handleModeChange = useCallback(
    (next: EditorMode) => {
      setExpanded(false);
      if (next === 'code') {
        setMode('code');
        return;
      }
      if (canvasCode.current === input) {
        setCanvasError(null);
        setMode('canvas');
        return;
      }

      const result = parseFlowchart(input);
      if (!result.ok) {
        setCanvasError(result.error);
        setCanvasWarnings(NO_WARNINGS);
        setMode('canvas');
        return;
      }

      setCanvasError(null);
      setCanvasWarnings(result.warnings);
      loadGraph(result.graph);
      setMode('canvas');
    },
    [input, loadGraph],
  );

  const handleStartFlowchart = useCallback(() => {
    const result = parseFlowchart(FLOW_SAMPLE);
    if (!result.ok) return;
    setCanvasError(null);
    setCanvasWarnings(NO_WARNINGS);
    loadGraph(result.graph);
  }, [loadGraph]);

  const handleToggleExpanded = useCallback(() => {
    setExpanded((current) => !current);
  }, []);

  useEffect(() => {
    if (!expanded || mode !== 'canvas') return;
    const frame = window.requestAnimationFrame(() => {
      void fitView(FIT_VIEW_OPTIONS);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [expanded, mode, fitView]);

  const handleClear = useCallback(() => {
    setExpanded(false);
    clearCode();
    handleClearCanvas();
    canvasCode.current = '';
    setMode('code');
    setCanvasError(null);
    setCanvasWarnings(NO_WARNINGS);
  }, [clearCode, handleClearCanvas]);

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
      {canvasWarnings.length > 0 && mode === 'canvas' && (
        <StatusMessage tone="warning" title="Opened with changes">
          <List.Root ps="4">
            {canvasWarnings.map((warning) => (
              <List.Item key={warning}>{warning}</List.Item>
            ))}
          </List.Root>
        </StatusMessage>
      )}

      <SegmentedField
        label="Editor"
        value={mode}
        options={editorModes}
        width="fit-content"
        onChange={handleModeChange}
      />

      {mode === 'code' ? (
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
            <ExpandableSurface
              label="preview"
              expanded={expanded}
              onToggle={handleToggleExpanded}
              height={{ base: '24rem', lg: '36rem' }}
            >
              <MermaidPreview
                svg={svg}
                fitToken={expanded ? 'expanded' : 'inline'}
              />
            </ExpandableSurface>
          </EditorPanel>
        </ToolPanels>
      ) : canvasError ? (
        <StatusMessage tone="info" title="Canvas edits flowcharts">
          <Stack gap="3" align="flex-start">
            <Text>{canvasError}</Text>
            <Button
              size="sm"
              colorPalette="accent"
              onClick={handleStartFlowchart}
            >
              Start a flowchart
            </Button>
          </Stack>
        </StatusMessage>
      ) : (
        <Stack gap="4">
          <LayoutToolbar
            direction={direction}
            hasElements={hasElements}
            onDirectionChange={handleDirectionChange}
            onAutoLayout={handleAutoLayout}
          />
          <Stack as="section" aria-label="Flow canvas" gap="2">
            <ExpandableSurface
              label="canvas"
              expanded={expanded}
              onToggle={handleToggleExpanded}
              height={{ base: '28rem', lg: '36rem' }}
            >
              <Box ref={canvasRef} h="100%" css={canvasTheme}>
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  nodeTypes={nodeTypes}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={onConnect}
                  deleteKeyCode={DELETE_KEYS}
                  forceColorMode="dark"
                  fitView
                  fitViewOptions={FIT_VIEW_OPTIONS}
                  minZoom={0.2}
                  style={{ width: '100%', height: '100%' }}
                >
                  <Background variant={BackgroundVariant.Dots} gap={20} />
                  <Controls />
                  <CanvasPanel
                    selectedNode={selectedNode}
                    selectedEdge={selectedEdge}
                    hasSelection={hasSelection}
                    hasElements={hasElements}
                    onAddNode={handleAddNode}
                    onDeleteSelection={handleDeleteSelection}
                    onClearCanvas={handleClearCanvas}
                    onNodeLabelChange={handleNodeLabelChange}
                    onNodeShapeChange={handleNodeShapeChange}
                    onEdgeLabelChange={handleEdgeLabelChange}
                    onEdgeStyleChange={handleEdgeStyleChange}
                  />
                </ReactFlow>
              </Box>
            </ExpandableSurface>
            <Text fontSize="sm" color="fg.muted">
              Drag from a handle to connect shapes, double-click a shape to
              rename it, and press Delete or Backspace to remove the selection.
            </Text>
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}

export function MermaidScreen() {
  return (
    <ReactFlowProvider>
      <MermaidWorkspace />
    </ReactFlowProvider>
  );
}
