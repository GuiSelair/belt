'use client';

import '@xyflow/react/dist/style.css';

import NextLink from 'next/link';
import { Box, Button, List, Stack, Text } from '@chakra-ui/react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type NodeTypes,
} from '@xyflow/react';
import { ExternalLink } from 'lucide-react';

import { CodeEditor } from '@/components/editor/CodeEditor';
import { CopyButton } from '@/components/tool/CopyButton';
import { EditorPanel } from '@/components/tool/EditorPanel';
import { InputActions } from '@/components/tool/InputActions';
import { StatusMessage } from '@/components/tool/StatusMessage';
import { ToolPanels } from '@/components/tool/ToolPanels';

import { EditorToolbar } from './EditorToolbar';
import { ShapeNode } from './nodes/ShapeNode';
import { useMermaidFlowEditorScreen } from './useMermaidFlowEditorScreen';

const nodeTypes: NodeTypes = { shape: ShapeNode };
const DELETE_KEYS = ['Backspace', 'Delete'];
const FIT_VIEW_OPTIONS = { padding: 0.2 };

const canvasTheme = {
  '--xy-background-color': 'var(--chakra-colors-bg-subtle)',
  '--xy-background-pattern-color': 'var(--chakra-colors-navy-700)',
  '--xy-minimap-background-color': 'var(--chakra-colors-bg)',
  '--xy-minimap-mask-background-color': 'rgba(23, 34, 85, 0.7)',
  '--xy-minimap-node-background-color': 'var(--chakra-colors-navy-500)',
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

function MermaidFlowEditor() {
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
    importCode,
    setImportCode,
    canImport,
    importError,
    importWarnings,
    exportedCode,
    viewerHref,
    handleAddNode,
    handleDirectionChange,
    handleAutoLayout,
    handleDeleteSelection,
    handleClearCanvas,
    handleNodeLabelChange,
    handleNodeShapeChange,
    handleEdgeLabelChange,
    handleEdgeStyleChange,
    handleImport,
    handleClearImport,
  } = useMermaidFlowEditorScreen();

  return (
    <Stack gap="6">
      <EditorToolbar
        direction={direction}
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        hasSelection={hasSelection}
        hasElements={hasElements}
        onAddNode={handleAddNode}
        onDirectionChange={handleDirectionChange}
        onAutoLayout={handleAutoLayout}
        onDeleteSelection={handleDeleteSelection}
        onClearCanvas={handleClearCanvas}
        onNodeLabelChange={handleNodeLabelChange}
        onNodeShapeChange={handleNodeShapeChange}
        onEdgeLabelChange={handleEdgeLabelChange}
        onEdgeStyleChange={handleEdgeStyleChange}
      />

      <Stack as="section" aria-label="Flow canvas" gap="2">
        <Box
          ref={canvasRef}
          h={{ base: '28rem', lg: '36rem' }}
          borderWidth="1px"
          borderColor="border"
          rounded="lg"
          overflow="hidden"
          css={canvasTheme}
        >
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
          >
            <Background variant={BackgroundVariant.Dots} gap={20} />
            <Controls />
            <MiniMap pannable zoomable />
          </ReactFlow>
        </Box>
        <Text fontSize="sm" color="fg.muted">
          Drag from a handle to connect shapes, double-click a shape to rename
          it, and press Delete or Backspace to remove the selection.
        </Text>
      </Stack>

      {importError && (
        <StatusMessage tone="error" title="Import failed">
          {importError}
        </StatusMessage>
      )}
      {importWarnings.length > 0 && (
        <StatusMessage tone="warning" title="Imported with changes">
          <List.Root ps="4">
            {importWarnings.map((warning) => (
              <List.Item key={warning}>{warning}</List.Item>
            ))}
          </List.Root>
        </StatusMessage>
      )}

      <ToolPanels>
        <EditorPanel
          title="Import Mermaid"
          actions={
            <InputActions
              runLabel="Import"
              canRun={canImport}
              onRun={handleImport}
              onClear={handleClearImport}
            />
          }
        >
          <CodeEditor
            label="Mermaid flowchart to import"
            language="text"
            value={importCode}
            onChange={setImportCode}
            minHeight="16rem"
            placeholder="Paste a Mermaid flowchart to edit it on the canvas…"
          />
        </EditorPanel>
        <EditorPanel
          title="Exported Mermaid"
          actions={
            <>
              {exportedCode ? (
                <Button asChild size="sm" variant="outline">
                  <NextLink href={viewerHref}>
                    <ExternalLink aria-hidden="true" />
                    Open in viewer
                  </NextLink>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled>
                  <ExternalLink aria-hidden="true" />
                  Open in viewer
                </Button>
              )}
              <CopyButton value={exportedCode} />
            </>
          }
        >
          <CodeEditor
            label="Exported Mermaid flowchart"
            language="text"
            value={exportedCode}
            minHeight="16rem"
            readOnly
          />
        </EditorPanel>
      </ToolPanels>
    </Stack>
  );
}

export function MermaidFlowEditorScreen() {
  return (
    <ReactFlowProvider>
      <MermaidFlowEditor />
    </ReactFlowProvider>
  );
}
