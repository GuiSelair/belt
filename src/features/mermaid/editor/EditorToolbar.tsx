'use client';

import type { ComponentType } from 'react';

import { Button, Flex, HStack, Separator, Text } from '@chakra-ui/react';
import {
  Circle,
  Diamond,
  Eraser,
  LayoutGrid,
  Pill,
  RectangleHorizontal,
  Square,
  Trash2,
  type LucideProps,
} from 'lucide-react';

import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { ToolToolbar } from '@/components/tool/ToolToolbar';

import type { FlowDirection, FlowEdgeStyle, FlowShape } from './lib/types';
import {
  directionOptions,
  edgeStyleOptions,
  shapeOptions,
} from './mermaidEditorShared';

const shapeIcons: Record<FlowShape, ComponentType<LucideProps>> = {
  rectangle: Square,
  rounded: RectangleHorizontal,
  stadium: Pill,
  diamond: Diamond,
  circle: Circle,
};

export interface SelectedNodeFields {
  label: string;
  shape: FlowShape;
}

export interface SelectedEdgeFields {
  label: string;
  style: FlowEdgeStyle;
}

interface EditorToolbarProps {
  direction: FlowDirection;
  selectedNode: SelectedNodeFields | null;
  selectedEdge: SelectedEdgeFields | null;
  hasSelection: boolean;
  hasElements: boolean;
  onAddNode(shape: FlowShape): void;
  onDirectionChange(direction: FlowDirection): void;
  onAutoLayout(): void;
  onDeleteSelection(): void;
  onClearCanvas(): void;
  onNodeLabelChange(label: string): void;
  onNodeShapeChange(shape: FlowShape): void;
  onEdgeLabelChange(label: string): void;
  onEdgeStyleChange(style: FlowEdgeStyle): void;
}

interface AddShapeButtonProps {
  shape: FlowShape;
  label: string;
  onAdd(shape: FlowShape): void;
}

function AddShapeButton({ shape, label, onAdd }: AddShapeButtonProps) {
  const Icon = shapeIcons[shape];

  function handleClick() {
    onAdd(shape);
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export function EditorToolbar({
  direction,
  selectedNode,
  selectedEdge,
  hasSelection,
  hasElements,
  onAddNode,
  onDirectionChange,
  onAutoLayout,
  onDeleteSelection,
  onClearCanvas,
  onNodeLabelChange,
  onNodeShapeChange,
  onEdgeLabelChange,
  onEdgeStyleChange,
}: EditorToolbarProps) {
  return (
    <ToolToolbar label="Flow editor tools">
      <Flex direction="column" gap="1.5">
        <Text fontSize="sm" fontWeight="medium">
          Add shape
        </Text>
        <HStack gap="2" wrap="wrap">
          {shapeOptions.map((option) => (
            <AddShapeButton
              key={option.value}
              shape={option.value}
              label={option.label}
              onAdd={onAddNode}
            />
          ))}
        </HStack>
      </Flex>

      <SelectField
        label="Direction"
        value={direction}
        options={directionOptions}
        onChange={onDirectionChange}
      />

      <HStack gap="2">
        <Button
          size="sm"
          variant="outline"
          onClick={onAutoLayout}
          disabled={!hasElements}
        >
          <LayoutGrid aria-hidden="true" />
          Auto layout
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onDeleteSelection}
          disabled={!hasSelection}
        >
          <Trash2 aria-hidden="true" />
          Delete selected
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={onClearCanvas}
          disabled={!hasElements}
        >
          <Eraser aria-hidden="true" />
          Clear canvas
        </Button>
      </HStack>

      {(selectedNode || selectedEdge) && (
        <Separator orientation="vertical" alignSelf="stretch" />
      )}

      {selectedNode && (
        <HStack gap="3" align="flex-end">
          <TextField
            label="Node label"
            value={selectedNode.label}
            onChange={onNodeLabelChange}
          />
          <SelectField
            label="Shape"
            value={selectedNode.shape}
            options={shapeOptions}
            onChange={onNodeShapeChange}
          />
        </HStack>
      )}

      {selectedEdge && (
        <HStack gap="3" align="flex-end">
          <TextField
            label="Connection label"
            value={selectedEdge.label}
            onChange={onEdgeLabelChange}
          />
          <SelectField
            label="Line style"
            value={selectedEdge.style}
            options={edgeStyleOptions}
            onChange={onEdgeStyleChange}
          />
        </HStack>
      )}
    </ToolToolbar>
  );
}
