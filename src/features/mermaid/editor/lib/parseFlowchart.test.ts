import mermaid from 'mermaid';
import { describe, expect, it } from 'vitest';

import { parseFlowchart } from './parseFlowchart';
import { toMermaidFlowchart } from './toMermaidFlowchart';

function parseGraph(code: string) {
  const result = parseFlowchart(code);
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('parseFlowchart', () => {
  it('reads the direction, shapes and chained links', () => {
    const { graph, warnings } = parseGraph(`graph LR
      %% a comment
      A([Start]) --> B{Valid?}
      B -->|Yes| C[Done] --> D((End));
      B -. No .-> E(Retry)
      E ==> A`);

    expect(warnings).toEqual([]);
    expect(graph.direction).toBe('LR');
    expect(graph.nodes).toEqual([
      { id: 'A', label: 'Start', shape: 'stadium' },
      { id: 'B', label: 'Valid?', shape: 'diamond' },
      { id: 'C', label: 'Done', shape: 'rectangle' },
      { id: 'D', label: 'End', shape: 'circle' },
      { id: 'E', label: 'Retry', shape: 'rounded' },
    ]);
    expect(graph.edges).toEqual([
      { id: 'e1', source: 'A', target: 'B', label: '', style: 'solid' },
      { id: 'e2', source: 'B', target: 'C', label: 'Yes', style: 'solid' },
      { id: 'e3', source: 'C', target: 'D', label: '', style: 'solid' },
      { id: 'e4', source: 'B', target: 'E', label: 'No', style: 'dotted' },
      { id: 'e5', source: 'E', target: 'A', label: '', style: 'thick' },
    ]);
  });

  it('reads links without spaces and quoted labels', () => {
    const { graph } = parseGraph(
      'flowchart TB\n  a["Say #quot;hi#quot;; now"]-->b\n  a -- go --> c\n  b-.->|"x|y"|c',
    );

    expect(graph.direction).toBe('TD');
    expect(graph.nodes[0]).toEqual({
      id: 'a',
      label: 'Say "hi"; now',
      shape: 'rectangle',
    });
    expect(graph.edges.map(({ label, style }) => [label, style])).toEqual([
      ['', 'solid'],
      ['go', 'solid'],
      ['x|y', 'dotted'],
    ]);
  });

  it('keeps the shape of a node defined before its bare references', () => {
    const { graph } = parseGraph(
      'flowchart TD\n  A{Choice}\n  A --> B\n  B --> A',
    );

    expect(graph.nodes).toEqual([
      { id: 'A', label: 'Choice', shape: 'diamond' },
      { id: 'B', label: 'B', shape: 'rectangle' },
    ]);
  });

  it('warns about what it cannot import', () => {
    const { graph, warnings } = parseGraph(`flowchart TD
      subgraph one
        A --> B
      end
      classDef hot fill:#f00
      A & B --> C
      C[[Sub]] <--> D
      D ---x E
      this is not valid`);

    expect(graph.edges).toHaveLength(3);
    expect(warnings).toEqual([
      'Line 2: "subgraph" is not supported and was skipped.',
      'Line 5: "classDef" is not supported and was skipped.',
      'Line 6: "&" node groups are not supported and were skipped.',
      'Shape "[[…]]" was imported as rectangle.',
      'Bidirectional arrows were imported as one-way arrows.',
      'Circle and cross arrow heads were imported as regular arrows.',
      'Line 9 could not be imported: this is not valid',
    ]);
  });

  it('rejects code that is not a flowchart', () => {
    expect(parseFlowchart('sequenceDiagram\n  A->>B: hi')).toEqual({
      ok: false,
      error: 'The code must start with a "flowchart" or "graph" declaration.',
    });
  });

  it('round-trips through the exporter into code Mermaid accepts', async () => {
    const first = parseGraph(`flowchart RL
      start([Início]) --> check{"Is it #quot;ok#quot;?"}
      check ==>|Yes| done
      check -.->|No| retry("Retry<br/>later")
      retry --> stop(("Stop #35;1"))`).graph;

    const exported = toMermaidFlowchart(first);
    const second = parseGraph(exported).graph;

    expect(second).toEqual(first);
    await expect(mermaid.parse(exported)).resolves.toBeTruthy();
  });
});
