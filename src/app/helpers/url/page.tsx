import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { UrlScreen } from '@/features/url/UrlScreen';

export const metadata = buildToolMetadata('url');

export default function UrlPage() {
  return (
    <ToolPage toolId="url">
      <UrlScreen />
    </ToolPage>
  );
}
