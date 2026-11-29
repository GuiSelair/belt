export type FlowDirection = 'TD' | 'LR' | 'BT' | 'RL';

export type FlowShape =
  'rectangle' | 'rounded' | 'stadium' | 'diamond' | 'circle';

export type FlowEdgeStyle = 'solid' | 'dotted' | 'thick';

export interface FlowNode {
  id: string;
  label: string;
  shape: FlowShape;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  style: FlowEdgeStyle;
}

export interface FlowGraph {
  direction: FlowDirection;
  nodes: FlowNode[];
  edges: FlowEdge[];
}
