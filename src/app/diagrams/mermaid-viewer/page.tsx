import { Suspense } from 'react';

import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { MermaidViewerScreen } from '@/features/mermaid/viewer/MermaidViewerScreen';

export const metadata = buildToolMetadata('mermaid-viewer');

export default function MermaidViewerPage() {
  return (
    <ToolPage toolId="mermaid-viewer">
      <Suspense>
        <MermaidViewerScreen />
      </Suspense>
    </ToolPage>
  );
}
