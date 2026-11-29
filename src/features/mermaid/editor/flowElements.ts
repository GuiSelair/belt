import { MarkerType, Position, type Edge, type Node } from '@xyflow/react';

import { estimateNodeSize, layoutFlow } from './lib/layoutFlow';
import type {
  FlowDirection,
  FlowEdgeStyle,
  FlowGraph,
  FlowShape,
} from './lib/types';

export interface ShapeNodeData extends Record<string, unknown> {
  label: string;
  shape: FlowShape;
}

export interface StyledEdgeData extends Record<string, unknown> {
  label: string;
  style: FlowEdgeStyle;
}

export type ShapeFlowNode = Node<ShapeNodeData, 'shape'>;
export type StyledFlowEdge = Edge<StyledEdgeData> & {
  pathOptions?: { offset?: number; borderRadius?: number };
};

const BACK_EDGE_OFFSET = 48;

const EDGE_COLOR = '#A9B8F0';

const edgeStrokes: Record<
  FlowEdgeStyle,
  { strokeWidth: number; strokeDasharray?: string }
> = {
  solid: { strokeWidth: 1.5 },
  dotted: { strokeWidth: 1.5, strokeDasharray: '6 4' },
  thick: { strokeWidth: 3.5 },
};

const handlePositions: Record<
  FlowDirection,
  { source: Position; target: Position }
> = {
  TD: { source: Position.Bottom, target: Position.Top },
  BT: { source: Position.Top, target: Position.Bottom },
  LR: { source: Position.Right, target: Position.Left },
  RL: { source: Position.Left, target: Position.Right },
};

export function nextAvailableId(
  prefix: string,
  takenIds: ReadonlySet<string>,
): string {
  let index = takenIds.size + 1;
  while (takenIds.has(`${prefix}${index}`)) index++;
  return `${prefix}${index}`;
}

export function withHandlePositions(
  node: ShapeFlowNode,
  direction: FlowDirection,
): ShapeFlowNode {
  const { source, target } = handlePositions[direction];
  return { ...node, sourcePosition: source, targetPosition: target };
}

/** Derives what React Flow draws from the edge data, so data stays the single source. */
export function decorateEdge(edge: StyledFlowEdge): StyledFlowEdge {
  const data = edge.data ?? { label: '', style: 'solid' };
  return {
    ...edge,
    data,
    label: data.label || undefined,
    style: { stroke: EDGE_COLOR, ...edgeStrokes[data.style] },
    markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR },
    labelStyle: { fill: '#FFFFFF', fontSize: 12 },
    labelBgStyle: { fill: '#1E2B63' },
    labelBgPadding: [6, 4],
    labelBgBorderRadius: 4,
  };
}

export function withNodeSize(node: ShapeFlowNode): ShapeFlowNode {
  const { width, height } = estimateNodeSize({ id: node.id, ...node.data });
  return {
    ...node,
    width,
    height,
    initialWidth: width,
    initialHeight: height,
    style: { ...node.style, width, height },
  };
}

export function createShapeNode(
  id: string,
  data: ShapeNodeData,
  position: { x: number; y: number },
  direction: FlowDirection,
): ShapeFlowNode {
  return withNodeSize(
    withHandlePositions({ id, type: 'shape', position, data }, direction),
  );
}

function pointsBackward(
  source: { x: number; y: number },
  target: { x: number; y: number },
  direction: FlowDirection,
) {
  if (direction === 'TD') return source.y > target.y;
  if (direction === 'BT') return source.y < target.y;
  if (direction === 'LR') return source.x > target.x;
  return source.x < target.x;
}

/** Draws edges that run against the flow beside the forward edges. */
export function routeEdge(
  edge: StyledFlowEdge,
  nodes: readonly ShapeFlowNode[],
  direction: FlowDirection,
): StyledFlowEdge {
  const routed = decorateEdge(edge);
  const source = nodes.find((node) => node.id === edge.source);
  const target = nodes.find((node) => node.id === edge.target);
  const isBack =
    source !== undefined &&
    target !== undefined &&
    pointsBackward(source.position, target.position, direction);

  if (!isBack) return { ...routed, type: undefined, pathOptions: undefined };
  return {
    ...routed,
    type: 'smoothstep',
    pathOptions: { offset: BACK_EDGE_OFFSET, borderRadius: 12 },
  };
}

export function createStyledEdge(
  id: string,
  source: string,
  target: string,
  data: StyledEdgeData,
): StyledFlowEdge {
  return decorateEdge({ id, source, target, data });
}

export function toFlowGraph(
  nodes: readonly ShapeFlowNode[],
  edges: readonly StyledFlowEdge[],
  direction: FlowDirection,
): FlowGraph {
  return {
    direction,
    nodes: nodes.map(({ id, data }) => ({
      id,
      label: data.label,
      shape: data.shape,
    })),
    edges: edges.map(({ id, source, target, data }) => ({
      id,
      source,
      target,
      label: data?.label ?? '',
      style: data?.style ?? 'solid',
    })),
  };
}

export function fromFlowGraph(graph: FlowGraph) {
  const positions = layoutFlow(graph.nodes, graph.edges, graph.direction);

  const nodes = graph.nodes.map(({ id, label, shape }) =>
    createShapeNode(
      id,
      { label, shape },
      positions.get(id) ?? { x: 0, y: 0 },
      graph.direction,
    ),
  );
  const edges = graph.edges.map(({ id, source, target, label, style }) =>
    routeEdge(
      createStyledEdge(id, source, target, { label, style }),
      nodes,
      graph.direction,
    ),
  );

  return { nodes, edges };
}
