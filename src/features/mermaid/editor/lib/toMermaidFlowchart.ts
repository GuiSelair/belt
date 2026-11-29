import type { FlowEdgeStyle, FlowGraph, FlowNode, FlowShape } from './types';

const INDENT = '  ';
const VALID_ID = /^[\p{L}\p{N}_]+(?:-[\p{L}\p{N}_]+)*$/u;
const RESERVED_IDS = new Set(['end', 'graph', 'flowchart', 'subgraph']);

const shapeDelimiters: Record<FlowShape, [string, string]> = {
  rectangle: ['[', ']'],
  rounded: ['(', ')'],
  stadium: ['([', '])'],
  diamond: ['{', '}'],
  circle: ['((', '))'],
};

const edgeArrows: Record<FlowEdgeStyle, string> = {
  solid: '-->',
  dotted: '-.->',
  thick: '==>',
};

function sanitizeId(id: string): string {
  const cleaned = VALID_ID.test(id)
    ? id
    : id.replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^_+|_+$/g, '');
  const safe = cleaned === '' ? 'node' : cleaned;
  return RESERVED_IDS.has(safe.toLowerCase()) ? `${safe}_` : safe;
}

/** Maps every node id to a unique id Mermaid accepts. */
export function buildMermaidIds(
  nodes: readonly FlowNode[],
): Map<string, string> {
  const ids = new Map<string, string>();
  const used = new Set<string>();

  for (const node of nodes) {
    const base = sanitizeId(node.id);
    let candidate = base;
    for (let suffix = 2; used.has(candidate); suffix++) {
      candidate = `${base}_${suffix}`;
    }
    used.add(candidate);
    ids.set(node.id, candidate);
  }

  return ids;
}

function quoteText(text: string): string {
  const escaped = text
    .replaceAll('#', '#35;')
    .replaceAll('"', '#quot;')
    .replace(/\r?\n/g, '<br/>');
  return `"${escaped}"`;
}

function writeNode(node: FlowNode, id: string): string {
  const label = node.label.trim();
  if (node.shape === 'rectangle' && (label === '' || label === id)) return id;

  const [open, close] = shapeDelimiters[node.shape];
  return `${id}${open}${quoteText(label || id)}${close}`;
}

export function toMermaidFlowchart(graph: FlowGraph): string {
  const ids = buildMermaidIds(graph.nodes);
  const lines = [`flowchart ${graph.direction}`];

  for (const node of graph.nodes) {
    lines.push(INDENT + writeNode(node, ids.get(node.id)!));
  }

  for (const edge of graph.edges) {
    const source = ids.get(edge.source);
    const target = ids.get(edge.target);
    if (!source || !target) continue;

    const label = edge.label.trim();
    const text = label ? `|${quoteText(label)}|` : '';
    lines.push(`${INDENT}${source} ${edgeArrows[edge.style]}${text} ${target}`);
  }

  return lines.join('\n');
}
