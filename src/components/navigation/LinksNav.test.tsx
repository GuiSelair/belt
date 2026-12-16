import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { navSections } from '@/registry';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/',
}));

import { DesktopNav } from './DesktopNav';

describe('Links navigation', () => {
  it('lists regex101 in the useful links', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesktopNav sections={navSections} />);

    await user.click(screen.getByRole('button', { name: 'Links' }));

    const link = screen.getByRole('link', {
      name: /regex101\.com.*opens in a new tab/,
    });

    expect(link).toHaveAttribute('href', 'https://regex101.com/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });
});
