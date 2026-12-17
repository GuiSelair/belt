import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { UNIX_TIMESTAMP_SAMPLE } from './unixTimestampShared';
import { UnixTimestampScreen } from './UnixTimestampScreen';

const SAMPLE_UTC_LABEL = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeStyle: 'long',
  timeZone: 'UTC',
}).format(Number(UNIX_TIMESTAMP_SAMPLE) * 1000);

function utcRow() {
  const label = screen.getByText('UTC', { selector: 'dt' });
  const row = label.parentElement;
  if (!row) throw new Error('UTC row is missing');
  return row;
}

describe('UnixTimestampScreen', () => {
  it('shows the sample date only after the action', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UnixTimestampScreen />);

    expect(screen.queryByText(SAMPLE_UTC_LABEL)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show date' }));

    await waitFor(() => {
      expect(within(utcRow()).getByText(SAMPLE_UTC_LABEL)).toBeInTheDocument();
    });
  });

  it('disables the run button once the input is cleared', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UnixTimestampScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByRole('button', { name: 'Show date' })).toBeDisabled();
  });

  it('explains when the timestamp is invalid', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UnixTimestampScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('textbox', { name: 'UNIX timestamp' }));
    await user.paste('abc');
    await user.click(screen.getByRole('button', { name: 'Show date' }));

    expect(
      await screen.findByText('This is not a numeric UNIX timestamp.'),
    ).toBeInTheDocument();
  });

  it('keeps the previous date marked stale when the next run fails', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UnixTimestampScreen />);

    await user.click(screen.getByRole('button', { name: 'Show date' }));
    await waitFor(() => {
      expect(within(utcRow()).getByText(SAMPLE_UTC_LABEL)).toBeInTheDocument();
    });

    const input = screen.getByRole('textbox', { name: 'UNIX timestamp' });
    await user.clear(input);
    await user.paste('abc');
    await user.click(screen.getByRole('button', { name: 'Show date' }));

    expect(
      await screen.findByText('This is not a numeric UNIX timestamp.'),
    ).toBeInTheDocument();
    expect(within(utcRow()).getByText(SAMPLE_UTC_LABEL)).toBeInTheDocument();
    expect(
      screen.getByText('Stale — fix the input to update'),
    ).toBeInTheDocument();
  });
});
