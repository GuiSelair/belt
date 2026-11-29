'use client';

import {
  memo,
  useEffect,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

import { Box, chakra } from '@chakra-ui/react';
import {
  Handle,
  Position,
  useReactFlow,
  useUpdateNodeInternals,
  type NodeProps,
} from '@xyflow/react';

import { withNodeSize, type ShapeFlowNode } from '../flowElements';
import type { FlowShape } from '../lib/types';

const NODE_BG = '#263570';
const NODE_BORDER = '#5B78DD';
const SELECTED_BORDER = '#B9FC01';

const borderRadii: Record<FlowShape, string> = {
  diamond: '0',
  rectangle: '4px',
  rounded: '14px',
  stadium: '9999px',
  circle: '50%',
};

const LabelInput = chakra('input');

interface NodeLabelProps {
  label: string;
  isEditing: boolean;
  onCommit(label: string): void;
  onCancel(): void;
}

function NodeLabel({ label, isEditing, onCommit, onCancel }: NodeLabelProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    event.stopPropagation();
    if (event.key === 'Enter') onCommit(event.currentTarget.value);
    if (event.key === 'Escape') onCancel();
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    onCommit(event.currentTarget.value);
  }

  if (isEditing) {
    return (
      <LabelInput
        className="nodrag"
        aria-label="Node label"
        defaultValue={label}
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        w="full"
        minW="0"
        px="1"
        bg="navy.950"
        color="white"
        textAlign="center"
        fontSize="sm"
        rounded="sm"
        outline="none"
        borderWidth="1px"
        borderColor="brand.green"
      />
    );
  }

  return (
    <Box
      as="span"
      position="relative"
      color="white"
      fontSize="sm"
      lineHeight="20px"
      textAlign="center"
      whiteSpace="pre-wrap"
      wordBreak="break-word"
    >
      {label}
    </Box>
  );
}

function DiamondBackground({ selected }: { selected: boolean }) {
  return (
    <Box asChild position="absolute" inset="0" overflow="visible">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon
          points="50,1 99,50 50,99 1,50"
          fill={NODE_BG}
          stroke={selected ? SELECTED_BORDER : NODE_BORDER}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </Box>
  );
}

export const ShapeNode = memo(function ShapeNode({
  id,
  data,
  selected,
  sourcePosition = Position.Bottom,
  targetPosition = Position.Top,
}: NodeProps<ShapeFlowNode>) {
  const { setNodes } = useReactFlow<ShapeFlowNode>();
  const updateNodeInternals = useUpdateNodeInternals();
  const [isEditing, setIsEditing] = useState(false);
  const isDiamond = data.shape === 'diamond';

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, data.label, data.shape, updateNodeInternals]);

  function handleDoubleClick() {
    setIsEditing(true);
  }

  function handleCommit(label: string) {
    setIsEditing(false);
    if (label === data.label) return;
    setNodes((current) =>
      current.map((node) =>
        node.id === id
          ? withNodeSize({ ...node, data: { ...node.data, label } })
          : node,
      ),
    );
  }

  function handleCancel() {
    setIsEditing(false);
  }

  return (
    <Box
      position="relative"
      display="flex"
      alignItems="center"
      justifyContent="center"
      w="100%"
      h="100%"
      px={isDiamond ? '6' : '3'}
      bg={isDiamond ? 'transparent' : NODE_BG}
      borderWidth={isDiamond ? '0' : '2px'}
      borderColor={selected ? SELECTED_BORDER : NODE_BORDER}
      borderRadius={borderRadii[data.shape]}
      boxShadow={
        selected && !isDiamond ? '0 0 0 3px rgba(185, 252, 1, 0.25)' : undefined
      }
      onDoubleClick={handleDoubleClick}
    >
      {isDiamond && <DiamondBackground selected={Boolean(selected)} />}
      <Handle type="target" position={targetPosition} />
      <NodeLabel
        label={data.label}
        isEditing={isEditing}
        onCommit={handleCommit}
        onCancel={handleCancel}
      />
      <Handle type="source" position={sourcePosition} />
    </Box>
  );
});
