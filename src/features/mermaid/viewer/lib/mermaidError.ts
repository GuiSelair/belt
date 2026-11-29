import type { PositionedError } from '@/components/tool/SyntaxErrorAlert';
import { lineColumnToOffset } from '@/lib/textPosition';

export interface MermaidSyntaxError {
  message: string;
  position: (PositionedError & { offset: number }) | null;
}

interface JisonLocation {
  first_line?: number;
  first_column?: number;
}

interface ErrorWithHash {
  hash?: { loc?: JisonLocation; line?: number };
}

const POINTER_LINE = /^-*\^$/;
const LINE_IN_MESSAGE = /line (\d+)/i;

function readMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unknown Mermaid error';
}

/**
 * Drops the code excerpt, the `----^` pointer and the line jison writes in
 * the message, which can disagree with the location it reports.
 */
function cleanMessage(message: string): string {
  const lines = message.split('\n').map((line) => line.trim());
  const pointerIndex = lines.findIndex((line) => POINTER_LINE.test(line));
  const kept =
    pointerIndex > 0
      ? [...lines.slice(0, pointerIndex - 1), ...lines.slice(pointerIndex + 1)]
      : lines;
  return kept
    .filter(Boolean)
    .join(' ')
    .replace(/^(Parse|Lexical) error on line \d+[:.]?/, '$1 error:')
    .replace(/:$/, '');
}

function readLocation(error: unknown, message: string) {
  const hash = (error as ErrorWithHash | null)?.hash;
  const line =
    hash?.loc?.first_line ??
    (hash?.line !== undefined ? hash.line + 1 : undefined) ??
    Number(LINE_IN_MESSAGE.exec(message)?.[1] ?? NaN);
  if (!Number.isFinite(line) || line < 1) return null;

  const column = (hash?.loc?.first_column ?? 0) + 1;
  return { line, column };
}

export function toMermaidError(
  code: string,
  error: unknown,
): MermaidSyntaxError {
  const rawMessage = readMessage(error);
  const location = readLocation(error, rawMessage);
  const message = cleanMessage(rawMessage);

  if (!location) return { message, position: null };

  return {
    message,
    position: {
      message,
      ...location,
      offset: lineColumnToOffset(code, location.line, location.column),
    },
  };
}
