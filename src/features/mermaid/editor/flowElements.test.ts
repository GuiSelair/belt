import { Position } from '@xyflow/react';
import { describe, expect, it } from 'vitest';

import {
  decorateEdge,
  fromFlowGraph,
  nextAvailableId,
  toFlowGraph,
} from './flowElements';
import type { FlowGraph } from './lib/types';

const graph: FlowGraph = {
  direction: 'LR',
  nodes: [
    { id: 'a', label: 'Start', shape: 'stadium' },
    { id: 'b', label: 'End', shape: 'circle' },
  ],
  edges: [{ id: 'e1', source: 'a', target: 'b', label: 'go', style: 'dotted' }],
};

describe('flowElements', () => {
  it('converts a graph to canvas elements and back', () => {
    const { nodes, edges } = fromFlowGraph(graph);

    expect(nodes[0]).toMatchObject({
      type: 'shape',
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    });
    expect(nodes[1].position.x).toBeGreaterThan(nodes[0].position.x);
    expect(edges[0]).toMatchObject({ label: 'go' });
    expect(toFlowGraph(nodes, edges, 'LR')).toEqual(graph);
  });

  it('draws the edge style from its data', () => {
    const edge = decorateEdge({
      id: 'e1',
      source: 'a',
      target: 'b',
      data: { label: '', style: 'thick' },
    });

    expect(edge.label).toBeUndefined();
    expect(edge.style).toMatchObject({ strokeWidth: 3.5 });
  });

  it('offsets the edge that runs against the flow', () => {
    const { edges } = fromFlowGraph({
      direction: 'TD',
      nodes: [
        { id: 'a', label: 'A', shape: 'rectangle' },
        { id: 'b', label: 'B', shape: 'diamond' },
      ],
      edges: [
        { id: 'down', source: 'a', target: 'b', label: '', style: 'solid' },
        { id: 'up', source: 'b', target: 'a', label: 'No', style: 'dotted' },
      ],
    });

    expect(edges.find((edge) => edge.id === 'down')?.type).toBeUndefined();
    expect(edges.find((edge) => edge.id === 'up')).toMatchObject({
      type: 'smoothstep',
      pathOptions: { offset: 48 },
    });
  });

  it('finds the next id that is not taken', () => {
    expect(nextAvailableId('n', new Set(['n1', 'n3']))).toBe('n4');
    expect(nextAvailableId('n', new Set(['a', 'b']))).toBe('n3');
  });
});
