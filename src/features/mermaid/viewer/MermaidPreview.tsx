'use client';

import { memo } from 'react';

import { Box, Center, HStack, IconButton, Text } from '@chakra-ui/react';
import { Maximize, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
} from 'react-zoom-pan-pinch';

interface MermaidPreviewProps {
  svg: string;
  /** Changes when the frame is resized, so the diagram fits the new area. */
  fitToken?: string;
}

function PreviewControls() {
  const { zoomIn, zoomOut, fitToView, resetTransform } = useControls();

  function handleZoomIn() {
    void zoomIn();
  }
  function handleZoomOut() {
    void zoomOut();
  }
  function handleFit() {
    void fitToView();
  }
  function handleReset() {
    void resetTransform();
  }

  return (
    <HStack
      role="toolbar"
      aria-label="Preview controls"
      position="absolute"
      top="2"
      right="2"
      zIndex="1"
      gap="1"
      p="1"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border.muted"
      rounded="md"
    >
      <IconButton
        size="xs"
        variant="ghost"
        aria-label="Zoom in"
        onClick={handleZoomIn}
      >
        <ZoomIn aria-hidden="true" />
      </IconButton>
      <IconButton
        size="xs"
        variant="ghost"
        aria-label="Zoom out"
        onClick={handleZoomOut}
      >
        <ZoomOut aria-hidden="true" />
      </IconButton>
      <IconButton
        size="xs"
        variant="ghost"
        aria-label="Fit to view"
        onClick={handleFit}
      >
        <Maximize aria-hidden="true" />
      </IconButton>
      <IconButton
        size="xs"
        variant="ghost"
        aria-label="Reset zoom"
        onClick={handleReset}
      >
        <RotateCcw aria-hidden="true" />
      </IconButton>
    </HStack>
  );
}

/** The SVG comes from Mermaid with `securityLevel: 'strict'`, which sanitizes labels. */
export const MermaidPreview = memo(function MermaidPreview({
  svg,
  fitToken = 'inline',
}: MermaidPreviewProps) {
  if (!svg) {
    return (
      <Center h="100%">
        <Text color="fg.muted">The diagram preview appears here.</Text>
      </Center>
    );
  }

  return (
    <Box
      position="relative"
      h="100%"
      bg="bg.subtle"
      cursor="grab"
      _active={{ cursor: 'grabbing' }}
    >
      <TransformWrapper
        key={`${fitToken}:${svg}`}
        minScale={0.1}
        maxScale={8}
        fitOnInit
        limitToBounds={false}
        wheel={{ step: 0.05 }}
        doubleClick={{ disabled: true }}
      >
        <PreviewControls />
        <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }}>
          <Box
            role="img"
            aria-label="Diagram preview"
            p="4"
            css={{ '& svg': { maxWidth: 'none', display: 'block' } }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </TransformComponent>
      </TransformWrapper>
    </Box>
  );
});
