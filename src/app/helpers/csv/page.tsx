import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { CsvEditorScreen } from '@/features/csv/CsvEditorScreen';

export const metadata = buildToolMetadata('csv-editor');

export default function CsvEditorPage() {
  return (
    <ToolPage toolId="csv-editor">
      <CsvEditorScreen />
    </ToolPage>
  );
}
