'use client';

import { useId } from 'react';

import { Button, Link, List, Stack } from '@chakra-ui/react';

const references = [
  {
    label: 'OpenAPI parameters',
    href: 'https://learn.openapis.org/specification/parameters.html',
  },
  {
    label: 'MDN URLSearchParams',
    href: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams',
  },
  {
    label: 'MDN encodeURI',
    href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURI',
  },
] as const;

interface ReferencesButtonProps {
  open: boolean;
  onToggle(): void;
}

export function ReferencesButton({ open, onToggle }: ReferencesButtonProps) {
  const listId = useId();

  return (
    <Stack gap="2" align="flex-start">
      <Button
        size="sm"
        variant="ghost"
        aria-expanded={open}
        aria-controls={listId}
        onClick={onToggle}
      >
        References
      </Button>
      {open && (
        <List.Root id={listId} gap="1" ps="4">
          {references.map((reference) => (
            <List.Item key={reference.href}>
              <Link
                href={reference.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {reference.label}
              </Link>
            </List.Item>
          ))}
        </List.Root>
      )}
    </Stack>
  );
}
