import { Suspense } from 'react';

import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { MermaidScreen } from '@/features/mermaid/MermaidScreen';

export const metadata = buildToolMetadata('mermaid');

export default function MermaidPage() {
  return (
    <ToolPage toolId="mermaid">
      <Suspense>
        <MermaidScreen />
      </Suspense>
    </ToolPage>
  );
}
