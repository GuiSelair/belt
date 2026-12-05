import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { taskLoaders } from '@/tasks/taskLoaders';
import { renderWithProviders } from '@/test/renderWithProviders';

import { CsvEditorScreen } from './CsvEditorScreen';
import { parseCsv } from './lib/csvDocument';

function mockDownload() {
  let blob: Blob | null = null;
  const names: string[] = [];
  vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
    blob = value as Blob;
    return 'blob:csv';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    function captureName(this: HTMLAnchorElement) {
      names.push(this.download);
    },
  );
  return {
    names,
    bytes: async () => {
      if (!blob) return new Uint8Array();
      return new Uint8Array(await blob.arrayBuffer());
    },
  };
}

describe('CsvEditorScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports the sheet with the chosen separator', async () => {
    const user = userEvent.setup();
    const download = mockDownload();
    renderWithProviders(<CsvEditorScreen />);

    expect(screen.getByText(/1 column, 1 row/)).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Tab' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Pipe (|)' }),
    ).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Separator'), ';');
    await user.clear(screen.getByRole('textbox', { name: 'Row 1, column A' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
      'Ana',
    );
    await user.click(screen.getByRole('button', { name: 'Add column' }));
    await user.click(screen.getByRole('button', { name: 'Row 1, column B' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Row 1, column B' }),
      '2',
    );
    await user.click(screen.getByRole('button', { name: 'Export' }));

    await waitFor(() => expect(download.names).toEqual(['data.csv']));
    const bytes = await download.bytes();
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe('Ana;2\r\n');
  });

  it('imports a file on the worker and keeps editing it', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CsvEditorScreen />);

    await user.selectOptions(screen.getByLabelText('Separator'), ';');
    const file = new File(['Ana;2\nBia;3\n'], 'people.csv', {
      type: 'text/csv',
    });
    await user.upload(screen.getByLabelText('CSV file'), file);

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Row 1, column A' }),
      ).toHaveValue('Ana'),
    );
    expect(
      screen.getByRole('button', { name: 'Row 2, column B' }),
    ).toHaveTextContent('3');
    expect(screen.getByLabelText('File name')).toHaveValue('people.csv');
    expect(screen.getByText(/2 columns, 2 rows/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add row' }));
    await user.click(screen.getByRole('button', { name: 'Add column' }));
    expect(screen.getByText(/3 columns, 3 rows/)).toBeInTheDocument();
  });

  it('shows the loading state until the worker finishes importing', async () => {
    let finish = () => {};
    const released = new Promise<void>((resolve) => {
      finish = resolve;
    });
    vi.spyOn(taskLoaders, 'parseCsv').mockResolvedValue(async (payload) => {
      await released;
      return parseCsv(payload);
    });
    const user = userEvent.setup();
    renderWithProviders(<CsvEditorScreen />);

    await user.upload(
      screen.getByLabelText('CSV file'),
      new File(['Ana,Bia\n'], 'names.csv', { type: 'text/csv' }),
    );

    const importing = await screen.findByRole('button', { name: /Importing…/ });
    expect(importing).toBeDisabled();
    expect(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
    ).toHaveValue('');

    finish();

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Row 1, column A' }),
      ).toHaveValue('Ana'),
    );
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled();
  });

  it('keeps the sheet when the file is not valid csv', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CsvEditorScreen />);

    await user.type(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
      'keep',
    );
    await user.upload(
      screen.getByLabelText('CSV file'),
      new File(['"open'], 'broken.csv', { type: 'text/csv' }),
    );

    expect(
      await screen.findByText('Row 1 has an unclosed quote.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
    ).toHaveValue('keep');
  });

  it('uses the first row as column titles and writes it back', async () => {
    const user = userEvent.setup();
    const download = mockDownload();
    renderWithProviders(<CsvEditorScreen />);

    await user.type(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
      'Name',
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'First row is a header' }),
    );

    expect(screen.getByText(/1 column, 0 rows/)).toBeInTheDocument();
    expect(screen.getByText(/first row is the header/)).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Header, column A' }),
    ).toHaveValue('Name');
    expect(
      screen.queryByRole('button', { name: 'Row 1, column A' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove row' })).toBeDisabled();

    await user.click(
      screen.getByRole('checkbox', { name: 'First row is a header' }),
    );
    expect(
      screen.getByRole('textbox', { name: 'Row 1, column A' }),
    ).toHaveValue('Name');

    await user.click(
      screen.getByRole('checkbox', { name: 'First row is a header' }),
    );
    await user.click(screen.getByRole('button', { name: 'Export' }));

    await waitFor(() => expect(download.names).toEqual(['data.csv']));
    const bytes = await download.bytes();
    expect(
      new TextDecoder().decode(bytes.subarray(3)).startsWith('Name\r\n'),
    ).toBe(true);
  });

  it('types into the next cell after tabbing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CsvEditorScreen />);

    await user.click(screen.getByRole('button', { name: 'Add column' }));
    await user.click(screen.getByRole('button', { name: 'Add row' }));
    const first = screen.getByRole('textbox', { name: 'Row 1, column A' });
    await user.click(first);
    await user.type(first, 'Ana');
    await user.tab();

    const second = await screen.findByRole('textbox', {
      name: 'Row 1, column B',
    });
    expect(second).toHaveFocus();
    await user.keyboard('Lisboa');
    expect(second).toHaveValue('Lisboa');

    await user.tab();
    expect(
      screen.getByRole('textbox', { name: 'Row 2, column A' }),
    ).toHaveFocus();
  });
});
