export interface SvgSize {
  width: number;
  height: number;
}

const VIEW_BOX =
  /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/;
const FALLBACK_SIZE: SvgSize = { width: 800, height: 600 };
const PNG_BACKGROUND = '#172255';

export function readSvgSize(svg: string): SvgSize {
  const match = VIEW_BOX.exec(svg);
  if (!match) return FALLBACK_SIZE;

  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width > 0 && height > 0)) return FALLBACK_SIZE;
  return { width, height };
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function svgToBlob(svg: string): Blob {
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load the SVG image'));
    image.src = source;
  });
}

/** Mermaid sets `width="100%"`, which leaves the image without a size. */
export function withPixelSize(svg: string, { width, height }: SvgSize) {
  return svg.replace(/<svg\b[^>]*>/, (tag) => {
    const sized = tag
      .replace(/\swidth="[^"]*"/, '')
      .replace(/\sheight="[^"]*"/, '');
    return sized.replace('<svg', `<svg width="${width}" height="${height}"`);
  });
}

/** A data URL keeps the canvas untainted when labels use foreignObject. */
export async function svgToPng(svg: string, scale = 2): Promise<Blob> {
  const size = readSvgSize(svg);
  const { width, height } = size;
  const image = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(withPixelSize(svg, size))}`,
  );

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');

  context.fillStyle = PNG_BACKGROUND;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export the PNG image'));
    }, 'image/png');
  });
}
