'use client';

import { Button } from '@chakra-ui/react';
import { LayoutGrid } from 'lucide-react';

import { SelectField } from '@/components/form/SelectField';
import { ToolToolbar } from '@/components/tool/ToolToolbar';

import type { FlowDirection } from './lib/types';
import { directionOptions } from './mermaidEditorShared';

interface LayoutToolbarProps {
  direction: FlowDirection;
  hasElements: boolean;
  onDirectionChange(direction: FlowDirection): void;
  onAutoLayout(): void;
}

export function LayoutToolbar({
  direction,
  hasElements,
  onDirectionChange,
  onAutoLayout,
}: LayoutToolbarProps) {
  return (
    <ToolToolbar label="Layout tools">
      <SelectField
        label="Direction"
        value={direction}
        options={directionOptions}
        onChange={onDirectionChange}
      />
      <Button
        size="sm"
        variant="outline"
        onClick={onAutoLayout}
        disabled={!hasElements}
      >
        <LayoutGrid aria-hidden="true" />
        Auto layout
      </Button>
    </ToolToolbar>
  );
}
