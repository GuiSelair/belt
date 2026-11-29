'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
} from '@xyflow/react';

import {
  createShapeNode,
  createStyledEdge,
  decorateEdge,
  fromFlowGraph,
  nextAvailableId,
  routeEdge,
  toFlowGraph,
  withHandlePositions,
  withNodeSize,
  type ShapeFlowNode,
  type ShapeNodeData,
  type StyledEdgeData,
  type StyledFlowEdge,
} from './flowElements';
import { estimateNodeSize, layoutFlow } from './lib/layoutFlow';
import { toMermaidFlowchart } from './lib/toMermaidFlowchart';
import type {
  FlowDirection,
  FlowEdgeStyle,
  FlowGraph,
  FlowShape,
} from './lib/types';

const FIT_VIEW_OPTIONS = { padding: 0.2, duration: 300 };
const defaultLabels: Record<FlowShape, string> = {
  rectangle: 'Step',
  rounded: 'Step',
  stadium: 'Start',
  diamond: 'Decision?',
  circle: 'Event',
};

function deselect<Element extends { selected?: boolean }>(element: Element) {
  return element.selected ? { ...element, selected: false } : element;
}

export function useFlowCanvas(onChange: (code: string) => void) {
  const { fitView, deleteElements } = useReactFlow<
    ShapeFlowNode,
    StyledFlowEdge
  >();
  const [nodes, setNodes, onNodesChange] = useNodesState<ShapeFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StyledFlowEdge>([]);
  const [direction, setDirection] = useState<FlowDirection>('TD');
  const [fitRequest, setFitRequest] = useState(0);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fitRequest === 0) return;
    void fitView(FIT_VIEW_OPTIONS);
  }, [fitRequest, fitView]);

  const exportedCode = useMemo(
    () =>
      nodes.length === 0
        ? ''
        : toMermaidFlowchart(toFlowGraph(nodes, edges, direction)),
    [nodes, edges, direction],
  );
  const onChangeRef = useRef(onChange);
  const publishedCode = useRef<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (
      publishedCode.current === null ||
      publishedCode.current === exportedCode
    ) {
      publishedCode.current = exportedCode;
      return;
    }
    publishedCode.current = exportedCode;
    onChangeRef.current(exportedCode);
  }, [exportedCode]);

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
    setFitRequest((request) => request + 1);
  }, []);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) => {
        const id = nextAvailableId(
          'e',
          new Set(current.map((edge) => edge.id)),
        );
        const edge = routeEdge(
          createStyledEdge(id, connection.source, connection.target, {
            label: '',
            style: 'solid',
          }),
          nodes,
          direction,
        );
        return addEdge(edge, current);
      });
    },
    [nodes, direction, setEdges],
  );

  const handleAddNode = useCallback(
    (shape: FlowShape) => {
      setNodes((current) => {
        const id = nextAvailableId(
          'n',
          new Set(current.map((node) => node.id)),
        );
        const data: ShapeNodeData = { label: defaultLabels[shape], shape };
        const size = estimateNodeSize({ id, ...data });
        const rightEdge = current.reduce(
          (max, node) =>
            Math.max(max, node.position.x + (node.width ?? size.width)),
          Number.NEGATIVE_INFINITY,
        );
        const top = current.reduce(
          (min, node) => Math.min(min, node.position.y),
          0,
        );
        const node = createShapeNode(
          id,
          data,
          {
            x: Number.isFinite(rightEdge) ? rightEdge + 48 : 0,
            y: top,
          },
          direction,
        );
        return [...current.map(deselect), { ...node, selected: true }];
      });
      setEdges((current) => current.map(deselect));
      scheduleFitView();
    },
    [direction, setNodes, setEdges, scheduleFitView],
  );

  const relayout = useCallback(
    (nextDirection: FlowDirection) => {
      const graph = toFlowGraph(nodes, edges, nextDirection);
      const positions = layoutFlow(graph.nodes, graph.edges, nextDirection);
      const nextNodes = nodes.map((node) =>
        withHandlePositions(
          withNodeSize({
            ...node,
            position: positions.get(node.id) ?? node.position,
          }),
          nextDirection,
        ),
      );
      setNodes(nextNodes);
      setEdges(edges.map((edge) => routeEdge(edge, nextNodes, nextDirection)));
      scheduleFitView();
    },
    [nodes, edges, setNodes, setEdges, scheduleFitView],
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
            ? withNodeSize({ ...node, data: { ...node.data, ...update } })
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

  const loadGraph = useCallback(
    (graph: FlowGraph) => {
      const flow = fromFlowGraph(graph);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      setDirection(graph.direction);
      scheduleFitView();
    },
    [setNodes, setEdges, scheduleFitView],
  );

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
  };
}
