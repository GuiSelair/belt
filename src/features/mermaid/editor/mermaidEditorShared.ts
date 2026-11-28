import type { SelectOption } from '@/components/form/SelectField';

import type { FlowDirection, FlowEdgeStyle, FlowShape } from './lib/types';

export const FLOW_SAMPLE = `flowchart TD
  idea([Idea]) --> draft[Draw on the canvas]
  draft --> ready{Looks good?}
  ready -->|Yes| export((Export))
  ready -.->|No| draft`;

export const directionOptions: SelectOption<FlowDirection>[] = [
  { value: 'TD', label: 'Top to bottom' },
  { value: 'LR', label: 'Left to right' },
  { value: 'BT', label: 'Bottom to top' },
  { value: 'RL', label: 'Right to left' },
];

export const shapeOptions: SelectOption<FlowShape>[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'stadium', label: 'Stadium' },
  { value: 'diamond', label: 'Decision' },
  { value: 'circle', label: 'Circle' },
];

export const edgeStyleOptions: SelectOption<FlowEdgeStyle>[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'dotted', label: 'Dotted' },
  { value: 'thick', label: 'Thick' },
];
