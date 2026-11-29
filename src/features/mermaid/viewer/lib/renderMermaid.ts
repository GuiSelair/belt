import type { Mermaid, MermaidConfig } from 'mermaid';

import { toMermaidError, type MermaidSyntaxError } from './mermaidError';

export type RenderMermaidResult =
  { ok: true; svg: string } | { ok: false; error: MermaidSyntaxError };

const mermaidConfig: MermaidConfig = {
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  darkMode: true,
  htmlLabels: false,
  flowchart: { wrappingWidth: 240, padding: 16 },
  themeVariables: {
    background: '#172255',
    primaryColor: '#263570',
    primaryTextColor: '#FFFFFF',
    primaryBorderColor: '#5B78DD',
    secondaryColor: '#30417F',
    tertiaryColor: '#1E2B63',
    lineColor: '#A9B8F0',
    textColor: '#CBD5F7',
    noteBkgColor: '#3D52A6',
    noteTextColor: '#FFFFFF',
  },
};

let mermaidPromise: Promise<Mermaid> | null = null;
let renderCount = 0;

function loadMermaid(): Promise<Mermaid> {
  mermaidPromise ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize(mermaidConfig);
    return mermaid;
  });
  return mermaidPromise;
}

function removeLeftovers(id: string) {
  document.getElementById(id)?.remove();
  document.getElementById(`d${id}`)?.remove();
}

/** Runs on the main thread: Mermaid measures text with the DOM. */
export async function renderMermaid(
  code: string,
): Promise<RenderMermaidResult> {
  const mermaid = await loadMermaid();

  try {
    await mermaid.parse(code);
  } catch (error) {
    return { ok: false, error: toMermaidError(code, error) };
  }

  renderCount += 1;
  const id = `mermaid-preview-${renderCount}`;
  try {
    const { svg } = await mermaid.render(id, code);
    return { ok: true, svg };
  } catch (error) {
    return { ok: false, error: toMermaidError(code, error) };
  } finally {
    removeLeftovers(id);
  }
}
