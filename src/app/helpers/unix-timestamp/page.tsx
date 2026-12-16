import { ToolPage, buildToolMetadata } from '@/components/tool/ToolPage';
import { UnixTimestampScreen } from '@/features/unix-timestamp/UnixTimestampScreen';

export const metadata = buildToolMetadata('unix-timestamp');

export default function UnixTimestampPage() {
  return (
    <ToolPage toolId="unix-timestamp">
      <UnixTimestampScreen />
    </ToolPage>
  );
}
