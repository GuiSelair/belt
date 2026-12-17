import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';

import { UrlScreen } from './UrlScreen';

const sample = 'https://example.com/search';
const sampleWithQuery =
  'https://example.com/search?tag=json&tag=xml&kind=a&kind=b';

async function pasteUrl(value: string) {
  const user = userEvent.setup();
  renderWithProviders(<UrlScreen />);
  await user.click(screen.getByRole('button', { name: 'Clear' }));
  await user.click(screen.getByRole('textbox', { name: 'URL' }));
  await user.paste(value);
  return user;
}

describe('UrlScreen', () => {
  it('starts with a URL and no query parameters', () => {
    renderWithProviders(<UrlScreen />);

    const urlSection = screen.getByRole('group', { name: 'URL' });
    const querySection = screen.getByRole('group', { name: 'Query string' });

    expect(
      within(urlSection).getByRole('textbox', { name: 'URL' }),
    ).toHaveValue(sample);
    expect(
      within(urlSection).getByRole('region', { name: 'Preview' }),
    ).toHaveTextContent(sample);
    expect(
      within(urlSection).getByRole('button', { name: 'Copy' }),
    ).toBeInTheDocument();
    expect(
      within(urlSection).getByRole('button', { name: 'Encode' }),
    ).toBeInTheDocument();
    expect(
      within(urlSection).getByRole('button', { name: 'Decode' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'References' }),
    ).not.toBeInTheDocument();
    expect(
      within(querySection).queryByRole('textbox', { name: 'Key' }),
    ).not.toBeInTheDocument();
    expect(
      within(querySection).getByRole('combobox', { name: 'Array style' }),
    ).toHaveValue('repeat');
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
  });

  it('encodes a URL that contains a space', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('textbox', { name: 'URL' }));
    await user.paste('https://example.com/search?q=hello world');
    await user.click(screen.getByRole('button', { name: 'Encode' }));

    const encoded = 'https://example.com/search?q=hello%20world';
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(encoded),
    );
    expect(screen.getByRole('region', { name: 'Preview' })).toHaveTextContent(
      encoded,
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

  it('adds a parameter to the URL', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UrlScreen />);

    await user.click(screen.getByRole('button', { name: 'Add parameter' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Value of new parameter' }),
      '1',
    );
    const key = screen.getByRole('textbox', { name: 'Key' });
    await user.type(key, 'page');

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      `${sample}?page=1`,
    );
  });

  it('removes a parameter from the URL', async () => {
    const user = await pasteUrl('https://example.com/search?q=belt&tag=json');

    await user.click(screen.getByRole('button', { name: 'Remove tag' }));

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      'https://example.com/search?q=belt',
    );
  });

  it('edits a query value in the URL', async () => {
    const user = await pasteUrl('https://example.com/search?q=belt');

    const value = screen.getByRole('textbox', { name: 'Value of q' });
    await user.clear(value);
    await user.type(value, 'tools');

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      'https://example.com/search?q=tools',
    );
  });

  it('applies one array style to every parameter', async () => {
    const user = await pasteUrl(sampleWithQuery);

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Array style' }),
      'comma',
    );

    expect(screen.getByRole('textbox', { name: 'URL' })).toHaveValue(
      'https://example.com/search?tag=json,xml&kind=a,b',
    );
    expect(screen.getByRole('region', { name: 'Preview' })).toHaveTextContent(
      'https://example.com/search?tag=json,xml&kind=a,b',
    );
  });
});
