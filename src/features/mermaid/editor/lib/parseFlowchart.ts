import type {
  FlowDirection,
  FlowEdge,
  FlowEdgeStyle,
  FlowGraph,
  FlowNode,
  FlowShape,
} from './types';

export type ParseFlowchartResult =
  | { ok: true; graph: FlowGraph; warnings: string[] }
  | { ok: false; error: string };

interface ParsedNode {
  id: string;
  label?: string;
  shape?: FlowShape;
}

interface ParsedLink {
  style: FlowEdgeStyle;
  label: string;
  isBidirectional: boolean;
  hasSpecialHead: boolean;
}

type ParsedStatement =
  | { kind: 'chain'; nodes: ParsedNode[]; links: ParsedLink[] }
  | { kind: 'group' }
  | { kind: 'invalid' };

interface ShapeSyntax {
  open: string;
  close: string;
  shape: FlowShape;
}

const HEADER = /^(?:flowchart|graph)(?:\s+(TD|TB|LR|RL|BT))?$/i;
const UNSUPPORTED_KEYWORD =
  /^(subgraph|end|classDef|class|style|linkStyle|click|direction|accTitle|accDescr)\b/;
const NODE_ID = /[\p{L}\p{N}_]+(?:-[\p{L}\p{N}_]+)*/uy;
const CLASS_SUFFIX = /:::[\w-]+/y;
const LINK_TEXT = /\s*\|(?:"([^"]*)"|([^|]*))\|/y;

/** Longer openers first, so `((` wins over `(`. */
const shapeSyntaxes: ShapeSyntax[] = [
  { open: '(((', close: ')))', shape: 'circle' },
  { open: '((', close: '))', shape: 'circle' },
  { open: '([', close: '])', shape: 'stadium' },
  { open: '[[', close: ']]', shape: 'rectangle' },
  { open: '[(', close: ')]', shape: 'rectangle' },
  { open: '{{', close: '}}', shape: 'diamond' },
  { open: '[/', close: '/]', shape: 'rectangle' },
  { open: '[\\', close: '\\]', shape: 'rectangle' },
  { open: '(', close: ')', shape: 'rounded' },
  { open: '[', close: ']', shape: 'rectangle' },
  { open: '{', close: '}', shape: 'diamond' },
  { open: '>', close: ']', shape: 'rectangle' },
];

const EXACT_OPENERS = new Set(['((', '([', '(', '[', '{']);

const linkPatterns: {
  regex: RegExp;
  style: FlowEdgeStyle;
  hasText: boolean;
}[] = [
  { regex: /(<?)-\.+-([>ox]?)/y, style: 'dotted', hasText: false },
  { regex: /(<?)(?:==+([>ox])|===+())/y, style: 'thick', hasText: false },
  { regex: /(<?)(?:--+([>ox])|---+())/y, style: 'solid', hasText: false },
  { regex: /(<?)-\.\s*(.+?)\s*\.+-([>ox])/y, style: 'dotted', hasText: true },
  {
    regex: /(<?)==(?![=>])\s*(.+?)\s*==+([>ox])/y,
    style: 'thick',
    hasText: true,
  },
  {
    regex: /(<?)--(?![->])\s*(.+?)\s*--+([>ox])/y,
    style: 'solid',
    hasText: true,
  },
];

function decodeText(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replaceAll('#quot;', '"')
    .replace(/#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .trim();
}

class Cursor {
  index = 0;

  constructor(readonly text: string) {}

  get isDone() {
    return this.index >= this.text.length;
  }

  skipSpaces() {
    while (/\s/.test(this.text[this.index] ?? '')) this.index++;
  }

  startsWith(value: string) {
    return this.text.startsWith(value, this.index);
  }

  match(regex: RegExp): RegExpExecArray | null {
    regex.lastIndex = this.index;
    const result = regex.exec(this.text);
    if (result) this.index = regex.lastIndex;
    return result;
  }
}

function readShapeText(cursor: Cursor, close: string): string | null {
  const { text } = cursor;
  let start = cursor.index;
  while (text[start] === ' ') start++;

  if (text[start] === '"') {
    const end = text.indexOf('"', start + 1);
    if (end === -1) return null;
    let after = end + 1;
    while (text[after] === ' ') after++;
    if (!text.startsWith(close, after)) return null;
    cursor.index = after + close.length;
    return text.slice(start + 1, end);
  }

  const end = text.indexOf(close, cursor.index);
  if (end === -1) return null;
  const label = text.slice(cursor.index, end);
  cursor.index = end + close.length;
  return label;
}

function readNode(cursor: Cursor, warnings: Set<string>): ParsedNode | null {
  const id = cursor.match(NODE_ID)?.[0];
  if (!id) return null;
  cursor.match(CLASS_SUFFIX);

  const syntax = shapeSyntaxes.find(({ open }) => cursor.startsWith(open));
  if (!syntax) return { id };

  cursor.index += syntax.open.length;
  const label = readShapeText(cursor, syntax.close);
  if (label === null) return null;
  cursor.match(CLASS_SUFFIX);

  if (!EXACT_OPENERS.has(syntax.open)) {
    warnings.add(
      `Shape "${syntax.open}…${syntax.close}" was imported as ${syntax.shape}.`,
    );
  }
  return { id, label: decodeText(label), shape: syntax.shape };
}

function readLink(cursor: Cursor): ParsedLink | null {
  for (const { regex, style, hasText } of linkPatterns) {
    const match = cursor.match(regex);
    if (!match) continue;

    const head = hasText ? match[3] : (match[2] ?? match[3] ?? '');
    let label = hasText ? match[2] : '';
    const pipeText = cursor.match(LINK_TEXT);
    if (pipeText) label = pipeText[1] ?? pipeText[2] ?? '';

    return {
      style,
      label: decodeText(label),
      isBidirectional: match[1] === '<',
      hasSpecialHead: head === 'o' || head === 'x',
    };
  }
  return null;
}

function parseStatement(text: string, warnings: Set<string>): ParsedStatement {
  const cursor = new Cursor(text);
  const nodes: ParsedNode[] = [];
  const links: ParsedLink[] = [];

  const first = readNode(cursor, warnings);
  if (!first) return { kind: 'invalid' };
  nodes.push(first);

  for (;;) {
    cursor.skipSpaces();
    if (cursor.isDone) return { kind: 'chain', nodes, links };
    if (cursor.startsWith('&')) return { kind: 'group' };

    const link = readLink(cursor);
    if (!link) return { kind: 'invalid' };
    cursor.skipSpaces();

    const node = readNode(cursor, warnings);
    if (!node) return { kind: 'invalid' };
    links.push(link);
    nodes.push(node);
  }
}

/** Splits on `;` outside quoted labels. */
function splitStatements(line: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') inQuotes = !inQuotes;
    if (char === ';' && !inQuotes) {
      statements.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  statements.push(current);

  return statements.map((statement) => statement.trim()).filter(Boolean);
}

function readStatements(code: string) {
  const lines = code.split(/\r?\n/);
  const statements: { line: number; text: string }[] = [];
  let inFrontMatter = lines[0]?.trim() === '---';

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (inFrontMatter) {
      if (index > 0 && line === '---') inFrontMatter = false;
      return;
    }
    if (line === '' || line.startsWith('%%')) return;

    for (const text of splitStatements(line)) {
      statements.push({ line: index + 1, text });
    }
  });

  return statements;
}

function toDirection(value: string | undefined): FlowDirection {
  const upper = value?.toUpperCase();
  if (upper === 'LR' || upper === 'RL' || upper === 'BT') return upper;
  return 'TD';
}

export function parseFlowchart(code: string): ParseFlowchartResult {
  const [header, ...statements] = readStatements(code);
  const headerMatch = header && HEADER.exec(header.text);
  if (!headerMatch) {
    return {
      ok: false,
      error: 'The code must start with a "flowchart" or "graph" declaration.',
    };
  }

  const warnings = new Set<string>();
  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];

  function upsertNode(parsed: ParsedNode) {
    const existing = nodes.get(parsed.id);
    if (existing && parsed.shape) {
      existing.label = parsed.label ?? existing.label;
      existing.shape = parsed.shape;
    } else if (!existing) {
      nodes.set(parsed.id, {
        id: parsed.id,
        label: parsed.label ?? parsed.id,
        shape: parsed.shape ?? 'rectangle',
      });
    }
  }

  for (const { line, text } of statements) {
    const keyword = UNSUPPORTED_KEYWORD.exec(text)?.[1];
    if (keyword) {
      if (keyword !== 'end') {
        warnings.add(
          `Line ${line}: "${keyword}" is not supported and was skipped.`,
        );
      }
      continue;
    }

    const statement = parseStatement(text, warnings);
    if (statement.kind === 'group') {
      warnings.add(
        `Line ${line}: "&" node groups are not supported and were skipped.`,
      );
      continue;
    }
    if (statement.kind === 'invalid') {
      warnings.add(`Line ${line} could not be imported: ${text}`);
      continue;
    }

    statement.nodes.forEach(upsertNode);
    statement.links.forEach((link, index) => {
      if (link.isBidirectional) {
        warnings.add('Bidirectional arrows were imported as one-way arrows.');
      }
      if (link.hasSpecialHead) {
        warnings.add(
          'Circle and cross arrow heads were imported as regular arrows.',
        );
      }
      edges.push({
        id: `e${edges.length + 1}`,
        source: statement.nodes[index].id,
        target: statement.nodes[index + 1].id,
        label: link.label,
        style: link.style,
      });
    });
  }

  return {
    ok: true,
    graph: {
      direction: toDirection(headerMatch[1]),
      nodes: [...nodes.values()],
      edges,
    },
    warnings: [...warnings],
  };
}
