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

const usefulLinks = [
  {
    name: 'transform.tools',
    href: 'https://transform.tools',
  },
  {
    name: 'webhook.cool',
    href: 'https://webhook.cool/',
  },
  {
    name: '4devs.com.br',
    href: 'https://www.4devs.com.br/',
  },
  {
    name: 'regex101.com',
    href: 'https://regex101.com/',
  },
] as const;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

describe('Links navigation', () => {
  it.each(usefulLinks)(
    'lists $name in the useful links',
    async (usefulLink) => {
      const user = userEvent.setup();
      renderWithProviders(<DesktopNav sections={navSections} />);

      await user.click(screen.getByRole('button', { name: 'Links' }));

      const link = screen.getByRole('link', {
        name: new RegExp(
          `${escapeRegExp(usefulLink.name)}.*opens in a new tab`,
        ),
      });

      expect(link).toHaveAttribute('href', usefulLink.href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    },
  );
});
