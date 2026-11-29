'use client';

import { useEffect, type ReactNode } from 'react';

import { Box, IconButton, type BoxProps } from '@chakra-ui/react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface ExpandableSurfaceProps {
  label: string;
  expanded: boolean;
  onToggle(): void;
  height: BoxProps['h'];
  children: ReactNode;
}

export function ExpandableSurface({
  label,
  expanded,
  onToggle,
  height,
  children,
}: ExpandableSurfaceProps) {
  useEffect(() => {
    if (!expanded) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onToggle();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expanded, onToggle]);

  const action = expanded ? `Exit expanded ${label}` : `Expand ${label}`;

  return (
    <>
      {expanded && (
        <Box
          position="fixed"
          inset="0"
          bg="blackAlpha.700"
          zIndex="overlay"
          onClick={onToggle}
        />
      )}
      <Box
        position={expanded ? 'fixed' : 'relative'}
        zIndex={expanded ? 'modal' : undefined}
        inset={expanded ? { base: '3', md: '6' } : undefined}
        h={expanded ? 'auto' : height}
        borderWidth="1px"
        borderColor="border"
        rounded="lg"
        overflow="hidden"
        bg="bg"
      >
        <IconButton
          position="absolute"
          top="2"
          left="2"
          zIndex="2"
          size="xs"
          variant="outline"
          bg="bg.panel"
          aria-label={action}
          aria-pressed={expanded}
          onClick={onToggle}
        >
          {expanded ? (
            <Minimize2 aria-hidden="true" />
          ) : (
            <Maximize2 aria-hidden="true" />
          )}
        </IconButton>
        {children}
      </Box>
    </>
  );
}
