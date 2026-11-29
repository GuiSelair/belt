import { describe, expect, it } from 'vitest';

import { buildMermaidIds, toMermaidFlowchart } from './toMermaidFlowchart';
import type { FlowGraph } from './types';

const graph: FlowGraph = {
  direction: 'LR',
  nodes: [
    { id: 'start', label: 'Start', shape: 'stadium' },
    { id: 'check', label: 'Is it "ok"?', shape: 'diamond' },
    { id: 'done', label: 'done', shape: 'rectangle' },
    { id: 'retry', label: 'Retry\nlater', shape: 'rounded' },
    { id: 'stop', label: 'Stop #1', shape: 'circle' },
  ],
  edges: [
    { id: 'e1', source: 'start', target: 'check', label: '', style: 'solid' },
    { id: 'e2', source: 'check', target: 'done', label: 'Yes', style: 'thick' },
    {
      id: 'e3',
      source: 'check',
      target: 'retry',
      label: 'No',
      style: 'dotted',
    },
    { id: 'e4', source: 'retry', target: 'stop', label: '', style: 'solid' },
  ],
};

describe('toMermaidFlowchart', () => {
  it('writes shapes, arrows and escaped labels', () => {
    expect(toMermaidFlowchart(graph)).toBe(
      [
        'flowchart LR',
        '  start(["Start"])',
        '  check{"Is it #quot;ok#quot;?"}',
        '  done',
        '  retry("Retry<br/>later")',
        '  stop(("Stop #35;1"))',
        '  start --> check',
        '  check ==>|"Yes"| done',
        '  check -.->|"No"| retry',
        '  retry --> stop',
      ].join('\n'),
    );
  });

  it('skips edges whose nodes were removed', () => {
    const code = toMermaidFlowchart({
      direction: 'TD',
      nodes: [{ id: 'a', label: 'A', shape: 'rectangle' }],
      edges: [
        { id: 'e1', source: 'a', target: 'gone', label: '', style: 'solid' },
      ],
    });

    expect(code).toBe('flowchart TD\n  a["A"]');
  });
});

describe('buildMermaidIds', () => {
  it('turns invalid and reserved ids into unique valid ids', () => {
    const ids = buildMermaidIds([
      { id: 'end', label: '', shape: 'rectangle' },
      { id: 'my node', label: '', shape: 'rectangle' },
      { id: 'my_node', label: '', shape: 'rectangle' },
      { id: '***', label: '', shape: 'rectangle' },
    ]);

    expect([...ids.values()]).toEqual(['end_', 'my_node', 'my_node_2', 'node']);
  });
});
