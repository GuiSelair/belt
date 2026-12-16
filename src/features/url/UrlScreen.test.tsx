import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { UrlScreen } from './UrlScreen';

const sample = 'https://example.com/search?q=belt&tag=json&tag=xml';

describe('UrlScreen', () => {
  it('encodes a URL that contains a space', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('textbox', { name: 'URL' }));
    await user.paste('https://example.com/search?q=hello world');
    await user.click(screen.getByRole('button', { name: 'Encode' }));

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
        'https://example.com/search?q=hello%20world',
      ),
    );
  });

  it('decodes a percent-encoded URL', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('textbox', { name: 'URL' }));
    await user.paste('https://example.com/search?q=hello%20world');
    await user.click(screen.getByRole('button', { name: 'Decode' }));

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
        'https://example.com/search?q=hello world',
      ),
    );
  });

  it('lists the sample tag values as an editable list', () => {
    renderWithProviders(<UrlScreen />);

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(sample);
    expect(screen.getByRole('textbox', { name: 'Value of q' })).toHaveValue(
      'belt',
    );
    expect(screen.getByRole('textbox', { name: 'Value 1 of tag' })).toHaveValue(
      'json',
    );
    expect(screen.getByRole('textbox', { name: 'Value 2 of tag' })).toHaveValue(
      'xml',
    );
  });

  it('adds a parameter to the URL', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Add parameter' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Value of new parameter' }),
      '1',
    );
    const keys = screen.getAllByRole('textbox', { name: 'Key' });
    const key = keys[keys.length - 1];
    if (!key) throw new Error('Missing parameter key field');
    await user.type(key, 'page');

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      `${sample}&page=1`,
    );
  });

  it('removes a parameter from the URL', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Remove tag' }));

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      'https://example.com/search?q=belt',
    );
  });

  it('edits a query value in the URL', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    const value = screen.getByRole('textbox', { name: 'Value of q' });
    await user.clear(value);
    await user.type(value, 'tools');

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      'https://example.com/search?q=tools&tag=json&tag=xml',
    );
  });

  it('shows references only after the button is opened', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    const references = screen.getByRole('button', { name: 'References' });
    expect(references).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('link', { name: 'OpenAPI parameters' }),
    ).not.toBeInTheDocument();

    await user.click(references);

    expect(references).toHaveAttribute('aria-expanded', 'true');
    const link = screen.getByRole('link', { name: 'OpenAPI parameters' });
    expect(link).toHaveAttribute(
      'href',
      'https://learn.openapis.org/specification/parameters.html',
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
