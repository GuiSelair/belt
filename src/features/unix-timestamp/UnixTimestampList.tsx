import { DataList } from '@chakra-ui/react';

import type { FormatUnixTimestampSuccess } from './lib/formatUnixTimestamp';

interface UnixTimestampListProps {
  result: FormatUnixTimestampSuccess;
}

const unitLabels = {
  seconds: 'Seconds',
  milliseconds: 'Milliseconds',
} as const;

export function UnixTimestampList({ result }: UnixTimestampListProps) {
  const rows = [
    { key: 'utc', label: 'UTC', value: result.utcLabel },
    { key: 'local', label: 'Local', value: result.localLabel },
    { key: 'unit', label: 'Unit', value: unitLabels[result.unit] },
  ];

  return (
    <DataList.Root orientation="horizontal" size="sm" gap="1.5">
      {rows.map((row) => (
        <DataList.Item key={row.key}>
          <DataList.ItemLabel color="fg.muted">{row.label}</DataList.ItemLabel>
          <DataList.ItemValue fontFamily="mono" wordBreak="break-all">
            {row.value}
          </DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  );
}
