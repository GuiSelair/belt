import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { MermaidScreen } from './MermaidScreen';
import { encodeShareCode } from './lib/shareCode';
import { renderMermaid } from './viewer/lib/renderMermaid';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => searchParams.current,
}));

vi.mock('./viewer/lib/renderMermaid', () => ({ renderMermaid: vi.fn() }));

const renderMermaidMock = vi.mocked(renderMermaid);

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class DOMMatrixReadOnlyStub {
  m22: number;
  constructor(transform?: string) {
    const scale = transform?.match(/scale\(([\d.]+)\)/)?.[1];
    this.m22 = scale === undefined ? 1 : Number(scale);
  }
}

/** React Flow measures the DOM, which jsdom does not lay out. */
beforeAll(() => {
  globalThis.ResizeObserver ??=
    ResizeObserverStub as unknown as typeof ResizeObserver;
  globalThis.DOMMatrixReadOnly ??=
    DOMMatrixReadOnlyStub as unknown as typeof DOMMatrixReadOnly;
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value: () => ({ x: 0, y: 0, width: 20, height: 10 }),
  });
  Object.defineProperties(HTMLElement.prototype, {
    offsetHeight: { configurable: true, get: () => 100 },
    offsetWidth: { configurable: true, get: () => 100 },
  });
});

function svgFor(label: string) {
  return `<svg viewBox="0 0 100 50"><text>${label}</text></svg>`;
}

function codeEditor() {
  return screen.getByRole('textbox', { name: 'Mermaid code' });
}

describe('MermaidScreen', () => {
  beforeEach(() => {
    searchParams.current = new URLSearchParams();
    renderMermaidMock.mockReset();
    renderMermaidMock.mockImplementation(async (code) => ({
      ok: true,
      svg: svgFor(code.split('\n')[0]),
    }));
  });

  it('renders the sample diagram without a run button', async () => {
    renderWithProviders(<MermaidScreen />);

    const preview = await screen.findByRole('img', { name: 'Diagram preview' });
    expect(preview).toHaveTextContent('flowchart TD');
    expect(screen.getByRole('button', { name: 'SVG' })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Expand preview' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Flow canvas' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the last preview and points to the error line', async () => {
    renderMermaidMock.mockImplementation(async (code) =>
      code.includes('broken')
        ? {
            ok: false,
            error: {
              message: 'Parse error',
              position: {
                message: 'Parse error',
                line: 1,
                column: 1,
                offset: 0,
              },
            },
          }
        : { ok: true, svg: svgFor('valid') },
    );
    const user = userEvent.setup();
    renderWithProviders(<MermaidScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    await user.click(codeEditor());
    await user.keyboard('broken');

    expect(await screen.findByText('Invalid Mermaid')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Go to line 1, column 1' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Diagram preview' }),
    ).toHaveTextContent('valid');
    expect(
      screen.getByText('Stale — fix the input to update'),
    ).toBeInTheDocument();
  });

  it('empties the preview on clear', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(
      screen.queryByRole('img', { name: 'Diagram preview' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeDisabled();
  });

  it('loads code shared through the url', async () => {
    searchParams.current = new URLSearchParams({
      code: encodeShareCode('sequenceDiagram\n  A->>B: hi'),
    });
    renderWithProviders(<MermaidScreen />);

    await waitFor(() =>
      expect(renderMermaidMock).toHaveBeenCalledWith(
        'sequenceDiagram\n  A->>B: hi',
      ),
    );
    expect(
      await screen.findByRole('img', { name: 'Diagram preview' }),
    ).toHaveTextContent('sequenceDiagram');
  });

  it('draws a flowchart on the optional canvas and writes it back to the code', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    await user.click(screen.getByRole('radio', { name: 'Canvas' }));

    expect(await screen.findByText('Valid syntax?')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: 'Diagram preview' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Opened with changes')).not.toBeInTheDocument();
    expect(document.querySelector('.react-flow__minimap')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Expand canvas' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Decision' }));
    await user.click(screen.getByRole('radio', { name: 'Code' }));

    expect(codeEditor()).toHaveTextContent('Decision?');
  });

  it('adds and renames shapes from the panel inside the canvas', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    await user.click(screen.getByRole('radio', { name: 'Canvas' }));
    const canvasTools = await screen.findByRole('group', {
      name: 'Canvas tools',
    });
    const layoutTools = screen.getByRole('group', { name: 'Layout tools' });
    expect(
      within(layoutTools).queryByRole('button', { name: 'Rectangle' }),
    ).not.toBeInTheDocument();

    await user.click(
      within(canvasTools).getByRole('button', { name: 'Rectangle' }),
    );
    const nodeLabel = within(canvasTools).getByRole('textbox', {
      name: 'Node label',
    });
    expect(nodeLabel).toHaveValue('Step');

    await user.type(nodeLabel, ' review');
    await user.click(screen.getByRole('radio', { name: 'Code' }));

    expect(codeEditor()).toHaveTextContent('Step review');
  });

  it('leaves other diagram types in the code editor', async () => {
    searchParams.current = new URLSearchParams({
      code: encodeShareCode('sequenceDiagram\n  A->>B: hi'),
    });
    const user = userEvent.setup();
    renderWithProviders(<MermaidScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    await user.click(screen.getByRole('radio', { name: 'Canvas' }));

    expect(screen.getByText('Canvas edits flowcharts')).toBeInTheDocument();
    expect(screen.queryByText('Valid syntax?')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start a flowchart' }));
    expect(await screen.findByText('Idea')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Code' }));
    expect(codeEditor()).toHaveTextContent('flowchart TD');
    expect(codeEditor()).not.toHaveTextContent('sequenceDiagram');
  });
});
