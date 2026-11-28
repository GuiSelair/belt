import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { encodeShareCode } from '../lib/shareCode';
import { MermaidViewerScreen } from './MermaidViewerScreen';
import { renderMermaid } from './lib/renderMermaid';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => searchParams.current,
}));

vi.mock('./lib/renderMermaid', () => ({ renderMermaid: vi.fn() }));

const renderMermaidMock = vi.mocked(renderMermaid);

function svgFor(label: string) {
  return `<svg viewBox="0 0 100 50"><text>${label}</text></svg>`;
}

describe('MermaidViewerScreen', () => {
  beforeEach(() => {
    searchParams.current = new URLSearchParams();
    renderMermaidMock.mockReset();
    renderMermaidMock.mockImplementation(async (code) => ({
      ok: true,
      svg: svgFor(code.split('\n')[0]),
    }));
  });

  it('renders the sample diagram without a run button', async () => {
    renderWithProviders(<MermaidViewerScreen />);

    const preview = await screen.findByRole('img', { name: 'Diagram preview' });
    expect(preview).toHaveTextContent('flowchart TD');
    expect(screen.getByRole('button', { name: 'SVG' })).toBeEnabled();
  });

  it('keeps the last preview and points to the error line', async () => {
    renderMermaidMock.mockImplementation(async (code) =>
      code.includes('broken')
        ? {
            ok: false,
            error: {
              message: 'Parse error on line 1',
              position: {
                message: 'Parse error on line 1',
                line: 1,
                column: 1,
                offset: 0,
              },
            },
          }
        : { ok: true, svg: svgFor('valid') },
    );
    const user = userEvent.setup();
    renderWithProviders(<MermaidViewerScreen />);
    await screen.findByRole('img', { name: 'Diagram preview' });

    const editor = screen.getByRole('textbox', { name: 'Mermaid code' });
    await user.click(editor);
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
    renderWithProviders(<MermaidViewerScreen />);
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
    renderWithProviders(<MermaidViewerScreen />);

    await waitFor(() =>
      expect(renderMermaidMock).toHaveBeenCalledWith(
        'sequenceDiagram\n  A->>B: hi',
      ),
    );
    expect(
      await screen.findByRole('img', { name: 'Diagram preview' }),
    ).toHaveTextContent('sequenceDiagram');
  });
});
