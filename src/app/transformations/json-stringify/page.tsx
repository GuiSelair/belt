import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { JsonStringifyScreen } from '@/features/json/stringify/JsonStringifyScreen';

export const metadata = buildToolMetadata('json-stringify');

export default function JsonStringifyPage() {
  return (
    <ToolPage toolId="json-stringify">
      <JsonStringifyScreen />
    </ToolPage>
  );
}
