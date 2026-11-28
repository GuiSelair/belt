import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { MermaidFlowEditorScreen } from './MermaidFlowEditorScreen';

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
  Object.defineProperties(HTMLElement.prototype, {
    offsetHeight: { configurable: true, get: () => 100 },
    offsetWidth: { configurable: true, get: () => 100 },
  });
});

function getExportedCode() {
  return screen.getByRole('textbox', { name: 'Exported Mermaid flowchart' });
}

describe('MermaidFlowEditorScreen', () => {
  it('exports the sample flow drawn on the canvas', () => {
    renderWithProviders(<MermaidFlowEditorScreen />);

    expect(getExportedCode()).toHaveTextContent('flowchart TD');
    expect(getExportedCode()).toHaveTextContent('ready -->|"Yes"| export');
    expect(screen.getByText('Looks good?')).toBeInTheDocument();
  });

  it('imports code into the canvas and reports what was skipped', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidFlowEditorScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled();

    await user.click(
      screen.getByRole('textbox', { name: 'Mermaid flowchart to import' }),
    );
    await user.paste('graph LR\n  a(Login) ==> b{{Token}}');
    await user.click(screen.getByRole('button', { name: 'Import' }));

    await waitFor(() =>
      expect(getExportedCode()).toHaveTextContent('a("Login") b{"Token"}'),
    );
    expect(getExportedCode()).toHaveTextContent('flowchart LR');
    expect(getExportedCode()).toHaveTextContent('a ==> b');
    expect(screen.getByText('Imported with changes')).toBeInTheDocument();
    expect(
      screen.getByText('Shape "{{…}}" was imported as diamond.'),
    ).toBeInTheDocument();
  });

  it('shows an error for code that is not a flowchart', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidFlowEditorScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(
      screen.getByRole('textbox', { name: 'Mermaid flowchart to import' }),
    );
    await user.keyboard('sequenceDiagram');
    await user.click(screen.getByRole('button', { name: 'Import' }));

    expect(await screen.findByText('Import failed')).toBeInTheDocument();
  });

  it('adds shapes and clears the canvas', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MermaidFlowEditorScreen />);

    await user.click(screen.getByRole('button', { name: 'Decision' }));

    expect(getExportedCode()).toHaveTextContent('n5{"Decision?"}');
    expect(screen.getByRole('textbox', { name: 'Node label' })).toHaveValue(
      'Decision?',
    );

    await user.click(screen.getByRole('button', { name: 'Clear canvas' }));

    expect(getExportedCode()).toHaveTextContent('');
    expect(
      screen.getByRole('button', { name: 'Open in viewer' }),
    ).toBeDisabled();
  });
});
