import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { JsonStringifyScreen } from './JsonStringifyScreen';

describe('JsonStringifyScreen', () => {
  it('formats the sample JSON.stringify string on demand', async () => {
    const user = userEvent.setup();
    renderWithProviders(<JsonStringifyScreen />);

    const output = screen.getByRole('textbox', {
      name: 'Formatted JSON output',
    });
    expect(output).toHaveTextContent('');

    await user.click(screen.getByRole('button', { name: 'To JSON' }));

    await waitFor(() => expect(output).toHaveTextContent('"name": "Belt"'));
    expect(output).toHaveTextContent('9007199254740993');
  });

  it('stringifies formatted JSON', async () => {
    const user = userEvent.setup();
    renderWithProviders(<JsonStringifyScreen />);

    await user.click(screen.getByRole('radio', { name: 'Stringify' }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('textbox', { name: 'JSON input' }));
    await user.paste('{\n  "name": "Belt"\n}');
    await user.click(screen.getByRole('button', { name: 'Stringify' }));

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'JSON.stringify output' }),
      ).toHaveTextContent(JSON.stringify('{"name":"Belt"}')),
    );
  });

  it('explains when the string is not JSON', async () => {
    const user = userEvent.setup();
    renderWithProviders(<JsonStringifyScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(
      screen.getByRole('textbox', { name: 'JSON.stringify string' }),
    );
    await user.paste('"hello"');
    await user.click(screen.getByRole('button', { name: 'To JSON' }));

    expect(
      await screen.findByText(/does not contain valid JSON/i),
    ).toBeInTheDocument();
  });

  it('disables the run button once the input is cleared', async () => {
    const user = userEvent.setup();
    renderWithProviders(<JsonStringifyScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByRole('button', { name: 'To JSON' })).toBeDisabled();
  });
});
