import dagre from '@dagrejs/dagre';

import type { FlowDirection, FlowEdge, FlowNode } from './types';

export interface NodeSize {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

const CHAR_WIDTH = 8;
const LINE_HEIGHT = 20;

/** Mirrors the minimum sizes of `ShapeNode`, so dagre spaces nodes like the canvas draws them. */
export function estimateNodeSize(node: FlowNode): NodeSize {
  const lines = node.label.split('\n');
  const longest = Math.max(...lines.map((line) => line.length), 1);
  const textWidth = longest * CHAR_WIDTH + 32;
  const textHeight = lines.length * LINE_HEIGHT + 24;

  if (node.shape === 'diamond') {
    const side = Math.max(100, textWidth * 0.8 + textHeight);
    return { width: side, height: side };
  }
  if (node.shape === 'circle') {
    const side = Math.max(80, textWidth, textHeight);
    return { width: side, height: side };
  }
  return { width: Math.max(120, textWidth), height: Math.max(48, textHeight) };
}

const rankDirections: Record<FlowDirection, 'TB' | 'LR' | 'BT' | 'RL'> = {
  TD: 'TB',
  LR: 'LR',
  BT: 'BT',
  RL: 'RL',
};

/** Returns the top-left corner of each node, as React Flow positions them. */
export function layoutFlow(
  nodes: readonly FlowNode[],
  edges: readonly FlowEdge[],
  direction: FlowDirection,
): Map<string, Point> {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({
    rankdir: rankDirections[direction],
    nodesep: 60,
    ranksep: 80,
  });
  graph.setDefaultEdgeLabel(() => ({}));

  for (const node of nodes) graph.setNode(node.id, estimateNodeSize(node));
  for (const edge of edges) {
    if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
      graph.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(graph);

  const positions = new Map<string, Point>();
  for (const node of nodes) {
    const { x = 0, y = 0, width, height } = graph.node(node.id);
    positions.set(node.id, { x: x - width / 2, y: y - height / 2 });
  }
  return positions;
}
