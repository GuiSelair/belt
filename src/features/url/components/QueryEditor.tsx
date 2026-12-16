'use client';

import { memo } from 'react';

import { Button, HStack, IconButton, Stack } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';

import { SelectField, type SelectOption } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';

import type { QueryArrayStyle, QueryParam } from '../lib/queryString';

const styleOptions: readonly SelectOption<QueryArrayStyle>[] = [
  { value: 'repeat', label: 'Repeated keys' },
  { value: 'comma', label: 'Comma-separated' },
  { value: 'space', label: 'Space-delimited' },
  { value: 'pipe', label: 'Pipe-delimited' },
];

interface QueryEditorProps {
  params: QueryParam[];
  onAdd(): void;
  onAddValue(id: string): void;
  onKeyChange(id: string, key: string): void;
  onValueChange(id: string, index: number, value: string): void;
  onStyleChange(id: string, style: QueryArrayStyle): void;
  onRemove(id: string): void;
}

interface QueryParamRowProps {
  param: QueryParam;
  onAddValue: QueryEditorProps['onAddValue'];
  onKeyChange: QueryEditorProps['onKeyChange'];
  onValueChange: QueryEditorProps['onValueChange'];
  onStyleChange: QueryEditorProps['onStyleChange'];
  onRemove: QueryEditorProps['onRemove'];
}

function valueLabel(name: string, index: number, count: number) {
  if (count === 1) return `Value of ${name}`;
  return `Value ${index + 1} of ${name}`;
}

const QueryParamRow = memo(function QueryParamRow({
  param,
  onAddValue,
  onKeyChange,
  onValueChange,
  onStyleChange,
  onRemove,
}: QueryParamRowProps) {
  const name = param.key || 'new parameter';

  function handleKeyChange(key: string) {
    onKeyChange(param.id, key);
  }

  function handleStyleChange(style: QueryArrayStyle) {
    onStyleChange(param.id, style);
  }

  function handleRemove() {
    onRemove(param.id);
  }

  function handleAddValue() {
    onAddValue(param.id);
  }

  return (
    <Stack gap="3">
      <HStack align="flex-start" gap="3" wrap="wrap">
        <TextField
          label="Key"
          value={param.key}
          onChange={handleKeyChange}
          flex="1"
        />
        <SelectField
          label={`Style of ${name}`}
          value={param.style}
          options={styleOptions}
          onChange={handleStyleChange}
          width="56"
        />
        <IconButton
          aria-label={`Remove ${name}`}
          variant="ghost"
          size="sm"
          mt="6"
          onClick={handleRemove}
        >
          <Trash2 aria-hidden="true" />
        </IconButton>
      </HStack>
      <HStack align="flex-start" gap="3" wrap="wrap">
        {param.values.map((value, index) => (
          <ValueField
            key={`${param.id}-${index}`}
            label={valueLabel(name, index, param.values.length)}
            value={value}
            index={index}
            paramId={param.id}
            onValueChange={onValueChange}
          />
        ))}
        <Button
          size="sm"
          variant="outline"
          mt="6"
          aria-label={`Add value to ${name}`}
          onClick={handleAddValue}
        >
          <Plus aria-hidden="true" />
          Add value
        </Button>
      </HStack>
    </Stack>
  );
});

interface ValueFieldProps {
  label: string;
  value: string;
  index: number;
  paramId: string;
  onValueChange: QueryEditorProps['onValueChange'];
}

function ValueField({
  label,
  value,
  index,
  paramId,
  onValueChange,
}: ValueFieldProps) {
  function handleChange(next: string) {
    onValueChange(paramId, index, next);
  }

  return (
    <TextField label={label} value={value} onChange={handleChange} flex="1" />
  );
}

export function QueryEditor({
  params,
  onAdd,
  onAddValue,
  onKeyChange,
  onValueChange,
  onStyleChange,
  onRemove,
}: QueryEditorProps) {
  return (
    <Stack gap="4">
      {params.map((param) => (
        <QueryParamRow
          key={param.id}
          param={param}
          onAddValue={onAddValue}
          onKeyChange={onKeyChange}
          onValueChange={onValueChange}
          onStyleChange={onStyleChange}
          onRemove={onRemove}
        />
      ))}
      <Button
        size="sm"
        variant="outline"
        alignSelf="flex-start"
        onClick={onAdd}
      >
        <Plus aria-hidden="true" />
        Add parameter
      </Button>
    </Stack>
  );
}
