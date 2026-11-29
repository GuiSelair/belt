'use client';

import type { ComponentType } from 'react';

import { Button, HStack, Separator, Stack, Text } from '@chakra-ui/react';
import { Panel } from '@xyflow/react';
import {
  Circle,
  Diamond,
  Eraser,
  Pill,
  RectangleHorizontal,
  Square,
  Trash2,
  type LucideProps,
} from 'lucide-react';

import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';

import type { FlowEdgeStyle, FlowShape } from './lib/types';
import { edgeStyleOptions, shapeOptions } from './mermaidEditorShared';

const PANEL_STYLE = { margin: 24 };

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

interface CanvasPanelProps {
  selectedNode: SelectedNodeFields | null;
  selectedEdge: SelectedEdgeFields | null;
  hasSelection: boolean;
  hasElements: boolean;
  onAddNode(shape: FlowShape): void;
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
    <Button size="xs" variant="outline" onClick={handleClick}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

interface NodeFieldsProps {
  node: SelectedNodeFields;
  onLabelChange(label: string): void;
  onShapeChange(shape: FlowShape): void;
}

function NodeFields({ node, onLabelChange, onShapeChange }: NodeFieldsProps) {
  return (
    <Stack gap="3">
      <Text fontSize="sm" fontWeight="medium">
        Selected shape
      </Text>
      <TextField
        label="Node label"
        value={node.label}
        onChange={onLabelChange}
      />
      <SelectField
        label="Shape"
        value={node.shape}
        options={shapeOptions}
        onChange={onShapeChange}
        width="full"
      />
    </Stack>
  );
}

interface EdgeFieldsProps {
  edge: SelectedEdgeFields;
  onLabelChange(label: string): void;
  onStyleChange(style: FlowEdgeStyle): void;
}

function EdgeFields({ edge, onLabelChange, onStyleChange }: EdgeFieldsProps) {
  return (
    <Stack gap="3">
      <Text fontSize="sm" fontWeight="medium">
        Selected connection
      </Text>
      <TextField
        label="Connection label"
        value={edge.label}
        onChange={onLabelChange}
      />
      <SelectField
        label="Line style"
        value={edge.style}
        options={edgeStyleOptions}
        onChange={onStyleChange}
        width="full"
      />
    </Stack>
  );
}

export function CanvasPanel({
  selectedNode,
  selectedEdge,
  hasSelection,
  hasElements,
  onAddNode,
  onDeleteSelection,
  onClearCanvas,
  onNodeLabelChange,
  onNodeShapeChange,
  onEdgeLabelChange,
  onEdgeStyleChange,
}: CanvasPanelProps) {
  const hasEditable = selectedNode !== null || selectedEdge !== null;

  return (
    <Panel position="top-right" style={PANEL_STYLE}>
      <Stack
        role="group"
        aria-label="Canvas tools"
        gap="4"
        w="72"
        p="3"
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border.muted"
        rounded="lg"
        shadow="md"
      >
        <Stack gap="2">
          <Text fontSize="sm" fontWeight="medium">
            Add shape
          </Text>
          <HStack gap="1.5" wrap="wrap">
            {shapeOptions.map((option) => (
              <AddShapeButton
                key={option.value}
                shape={option.value}
                label={option.label}
                onAdd={onAddNode}
              />
            ))}
          </HStack>
        </Stack>

        {selectedNode && (
          <>
            <Separator />
            <NodeFields
              node={selectedNode}
              onLabelChange={onNodeLabelChange}
              onShapeChange={onNodeShapeChange}
            />
          </>
        )}

        {selectedEdge && (
          <>
            <Separator />
            <EdgeFields
              edge={selectedEdge}
              onLabelChange={onEdgeLabelChange}
              onStyleChange={onEdgeStyleChange}
            />
          </>
        )}

        {!hasEditable && (
          <Text fontSize="sm" color="fg.muted">
            Select a shape or connection to edit it.
          </Text>
        )}

        <Separator />
        <HStack gap="2" wrap="wrap">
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
      </Stack>
    </Panel>
  );
}
