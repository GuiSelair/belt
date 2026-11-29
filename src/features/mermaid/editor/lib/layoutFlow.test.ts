import { describe, expect, it } from 'vitest';

import { estimateNodeSize, layoutFlow } from './layoutFlow';
import type { FlowEdge, FlowNode } from './types';

const nodes: FlowNode[] = [
  { id: 'a', label: 'A', shape: 'rectangle' },
  { id: 'b', label: 'B', shape: 'diamond' },
  { id: 'c', label: 'C', shape: 'circle' },
];

const edges: FlowEdge[] = [
  { id: 'e1', source: 'a', target: 'b', label: '', style: 'solid' },
  { id: 'e2', source: 'b', target: 'c', label: '', style: 'solid' },
  { id: 'e3', source: 'b', target: 'missing', label: '', style: 'solid' },
];

describe('layoutFlow', () => {
  it('stacks nodes top to bottom for TD', () => {
    const positions = layoutFlow(nodes, edges, 'TD');
    const [a, b, c] = nodes.map((node) => positions.get(node.id)!);

    expect(a.y).toBeLessThan(b.y);
    expect(b.y).toBeLessThan(c.y);
  });

  it('places nodes left to right for LR', () => {
    const positions = layoutFlow(nodes, edges, 'LR');
    const [a, b, c] = nodes.map((node) => positions.get(node.id)!);

    expect(a.x).toBeLessThan(b.x);
    expect(b.x).toBeLessThan(c.x);
  });
});

describe('estimateNodeSize', () => {
  it('grows with the label and keeps round shapes square', () => {
    const short = estimateNodeSize({ id: 'a', label: 'A', shape: 'rectangle' });
    const long = estimateNodeSize({
      id: 'a',
      label: 'A much longer label',
      shape: 'rectangle',
    });
    const circle = estimateNodeSize({ id: 'c', label: 'C', shape: 'circle' });

    expect(long.width).toBeGreaterThan(short.width);
    expect(circle.width).toBe(circle.height);
  });
});
