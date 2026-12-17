import { Box, Stack, Text } from '@chakra-ui/react';

interface UrlPreviewProps {
  value: string;
}

export function UrlPreview({ value }: UrlPreviewProps) {
  return (
    <Stack as="section" aria-label="Preview" gap="2">
      <Text fontSize="sm" fontWeight="medium">
        Preview
      </Text>
      <Box
        p="4"
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border"
        rounded="lg"
        minH="16"
      >
        {value ? (
          <Text
            as="code"
            display="block"
            fontFamily="mono"
            fontSize="sm"
            color="fg.highlight"
            wordBreak="break-all"
          >
            {value}
          </Text>
        ) : (
          <Text color="fg.muted">Encode or decode a URL to see it here.</Text>
        )}
      </Box>
    </Stack>
  );
}
