import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { MermaidFlowEditorScreen } from '@/features/mermaid/editor/MermaidFlowEditorScreen';

export const metadata = buildToolMetadata('mermaid-flow-editor');

export default function MermaidFlowEditorPage() {
  return (
    <ToolPage toolId="mermaid-flow-editor">
      <MermaidFlowEditorScreen />
    </ToolPage>
  );
}
