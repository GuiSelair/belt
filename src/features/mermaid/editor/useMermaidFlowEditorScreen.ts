'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import type { Route } from 'next';
import {
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
} from '@xyflow/react';

import { SHARE_CODE_PARAM, encodeShareCode } from '../lib/shareCode';
import {
  createShapeNode,
  createStyledEdge,
  decorateEdge,
  fromFlowGraph,
  nextAvailableId,
  toFlowGraph,
  withHandlePositions,
  type ShapeFlowNode,
  type ShapeNodeData,
  type StyledEdgeData,
  type StyledFlowEdge,
} from './flowElements';
import { estimateNodeSize, layoutFlow } from './lib/layoutFlow';
import { parseFlowchart } from './lib/parseFlowchart';
import { toMermaidFlowchart } from './lib/toMermaidFlowchart';
import type { FlowDirection, FlowEdgeStyle, FlowShape } from './lib/types';
import { FLOW_SAMPLE } from './mermaidEditorShared';

const FIT_VIEW_OPTIONS = { padding: 0.2, duration: 300 };
const NO_WARNINGS: string[] = [];
const STACK_OFFSET = 24;

const defaultLabels: Record<FlowShape, string> = {
  rectangle: 'Step',
  rounded: 'Step',
  stadium: 'Start',
  diamond: 'Decision?',
  circle: 'Event',
};

function buildInitialFlow() {
  const result = parseFlowchart(FLOW_SAMPLE);
  if (!result.ok) throw new Error(result.error);
  return { ...fromFlowGraph(result.graph), direction: result.graph.direction };
}

function deselect<Element extends { selected?: boolean }>(element: Element) {
  return element.selected ? { ...element, selected: false } : element;
}

export function useMermaidFlowEditorScreen() {
  const { fitView, screenToFlowPosition, deleteElements } = useReactFlow<
    ShapeFlowNode,
    StyledFlowEdge
  >();
  const [initialFlow] = useState(buildInitialFlow);
  const [nodes, setNodes, onNodesChange] = useNodesState<ShapeFlowNode>(
    initialFlow.nodes,
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<StyledFlowEdge>(
    initialFlow.edges,
  );
  const [direction, setDirection] = useState<FlowDirection>(
    initialFlow.direction,
  );
  const [importCode, setImportCode] = useState(FLOW_SAMPLE);
  const [importError, setImportError] = useState<string | null>(null);
  const [importWarnings, setImportWarnings] = useState(NO_WARNINGS);
  const canvasRef = useRef<HTMLDivElement>(null);

  const exportedCode = useMemo(
    () =>
      nodes.length === 0
        ? ''
        : toMermaidFlowchart(toFlowGraph(nodes, edges, direction)),
    [nodes, edges, direction],
  );
  const viewerHref = useMemo(
    () =>
      `/diagrams/mermaid-viewer?${SHARE_CODE_PARAM}=${encodeShareCode(exportedCode)}` as Route,
    [exportedCode],
  );

  const selectedNodes = nodes.filter((node) => node.selected);
  const selectedEdges = edges.filter((edge) => edge.selected);
  const selectedNode =
    selectedNodes.length === 1 && selectedEdges.length === 0
      ? selectedNodes[0]
      : null;
  const selectedEdge =
    selectedEdges.length === 1 && selectedNodes.length === 0
      ? selectedEdges[0]
      : null;

  const scheduleFitView = useCallback(() => {
    window.requestAnimationFrame(() => void fitView(FIT_VIEW_OPTIONS));
  }, [fitView]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) => {
        const id = nextAvailableId(
          'e',
          new Set(current.map((edge) => edge.id)),
        );
        const edge = createStyledEdge(
          id,
          connection.source,
          connection.target,
          {
            label: '',
            style: 'solid',
          },
        );
        return addEdge(edge, current);
      });
    },
    [setEdges],
  );

  const handleAddNode = useCallback(
    (shape: FlowShape) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const center = rect
        ? screenToFlowPosition({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          })
        : { x: 0, y: 0 };

      setNodes((current) => {
        const id = nextAvailableId(
          'n',
          new Set(current.map((node) => node.id)),
        );
        const data: ShapeNodeData = { label: defaultLabels[shape], shape };
        const size = estimateNodeSize({ id, ...data });
        const offset = (current.length % 5) * STACK_OFFSET;
        const node = createShapeNode(
          id,
          data,
          {
            x: center.x - size.width / 2 + offset,
            y: center.y - size.height / 2 + offset,
          },
          direction,
        );
        return [...current.map(deselect), { ...node, selected: true }];
      });
      setEdges((current) => current.map(deselect));
    },
    [direction, screenToFlowPosition, setNodes, setEdges],
  );

  const relayout = useCallback(
    (nextDirection: FlowDirection) => {
      setNodes((current) => {
        const graph = toFlowGraph(current, edges, nextDirection);
        const positions = layoutFlow(graph.nodes, graph.edges, nextDirection);
        return current.map((node) =>
          withHandlePositions(
            { ...node, position: positions.get(node.id) ?? node.position },
            nextDirection,
          ),
        );
      });
      scheduleFitView();
    },
    [edges, setNodes, scheduleFitView],
  );

  const handleDirectionChange = useCallback(
    (nextDirection: FlowDirection) => {
      setDirection(nextDirection);
      relayout(nextDirection);
    },
    [relayout],
  );

  const handleAutoLayout = useCallback(
    () => relayout(direction),
    [relayout, direction],
  );

  const handleDeleteSelection = useCallback(() => {
    void deleteElements({
      nodes: selectedNodes.map(({ id }) => ({ id })),
      edges: selectedEdges.map(({ id }) => ({ id })),
    });
  }, [deleteElements, selectedNodes, selectedEdges]);

  const handleClearCanvas = useCallback(() => {
    setNodes([]);
    setEdges([]);
  }, [setNodes, setEdges]);

  const updateSelectedNode = useCallback(
    (update: Partial<ShapeNodeData>) => {
      if (!selectedNode) return;
      setNodes((current) =>
        current.map((node) =>
          node.id === selectedNode.id
            ? { ...node, data: { ...node.data, ...update } }
            : node,
        ),
      );
    },
    [selectedNode, setNodes],
  );

  const updateSelectedEdge = useCallback(
    (update: Partial<StyledEdgeData>) => {
      if (!selectedEdge) return;
      setEdges((current) =>
        current.map((edge) =>
          edge.id === selectedEdge.id && edge.data
            ? decorateEdge({ ...edge, data: { ...edge.data, ...update } })
            : edge,
        ),
      );
    },
    [selectedEdge, setEdges],
  );

  const handleNodeLabelChange = useCallback(
    (label: string) => updateSelectedNode({ label }),
    [updateSelectedNode],
  );
  const handleNodeShapeChange = useCallback(
    (shape: FlowShape) => updateSelectedNode({ shape }),
    [updateSelectedNode],
  );
  const handleEdgeLabelChange = useCallback(
    (label: string) => updateSelectedEdge({ label }),
    [updateSelectedEdge],
  );
  const handleEdgeStyleChange = useCallback(
    (style: FlowEdgeStyle) => updateSelectedEdge({ style }),
    [updateSelectedEdge],
  );

  const handleImport = useCallback(() => {
    const result = parseFlowchart(importCode);
    if (!result.ok) {
      setImportError(result.error);
      setImportWarnings(NO_WARNINGS);
      return;
    }

    const flow = fromFlowGraph(result.graph);
    setNodes(flow.nodes);
    setEdges(flow.edges);
    setDirection(result.graph.direction);
    setImportError(null);
    setImportWarnings(result.warnings);
    scheduleFitView();
  }, [importCode, setNodes, setEdges, scheduleFitView]);

  const handleClearImport = useCallback(() => {
    setImportCode('');
    setImportError(null);
    setImportWarnings(NO_WARNINGS);
  }, []);

  return {
    canvasRef,
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    direction,
    selectedNode: selectedNode?.data ?? null,
    selectedEdge: selectedEdge?.data ?? null,
    hasSelection: selectedNodes.length > 0 || selectedEdges.length > 0,
    hasElements: nodes.length > 0,
    importCode,
    setImportCode,
    canImport: importCode.trim() !== '',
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
  };
}
