export type UnixTimestampUnit = 'auto' | 'seconds' | 'milliseconds';

export type ResolvedUnixTimestampUnit = Exclude<UnixTimestampUnit, 'auto'>;

export interface FormatUnixTimestampRequest {
  text: string;
  unit: UnixTimestampUnit;
  timeZone: string;
}

export interface UnixTimestampFormatError {
  message: string;
}

export interface FormatUnixTimestampSuccess {
  ok: true;
  utcIso: string;
  utcLabel: string;
  localLabel: string;
  timeZone: string;
  unit: ResolvedUnixTimestampUnit;
  epochMilliseconds: number;
}

export type FormatUnixTimestampResult =
  FormatUnixTimestampSuccess | { ok: false; error: UnixTimestampFormatError };

// Matches an optional sign and a decimal number, including a leading dot.
const NUMERIC_TIMESTAMP = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const MILLISECOND_THRESHOLD = '1000000000000';

const EMPTY_MESSAGE = 'Paste a UNIX timestamp.';
const NON_NUMERIC_MESSAGE = 'This is not a numeric UNIX timestamp.';
const OUT_OF_RANGE_MESSAGE = 'This timestamp is outside the valid date range.';

function failure(message: string): FormatUnixTimestampResult {
  return { ok: false, error: { message } };
}

function absoluteIntegerDigits(text: string) {
  // Removes a leading plus or minus.
  const unsigned = text.replace(/^[+-]/, '');
  const integerDigits = unsigned.split('.')[0] ?? '';
  // Removes leading zeros from the integer digits.
  const normalized = integerDigits.replace(/^0+/, '');
  return normalized === '' ? '0' : normalized;
}

function isMillisecondMagnitude(text: string) {
  const digits = absoluteIntegerDigits(text);
  if (digits.length !== MILLISECOND_THRESHOLD.length) {
    return digits.length > MILLISECOND_THRESHOLD.length;
  }
  return digits >= MILLISECOND_THRESHOLD;
}

function resolveUnit(
  text: string,
  unit: UnixTimestampUnit,
): ResolvedUnixTimestampUnit {
  if (unit !== 'auto') return unit;
  return isMillisecondMagnitude(text) ? 'milliseconds' : 'seconds';
}

function formatInstant(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeStyle: 'long',
    timeZone,
  }).format(date);
}

export function formatUnixTimestamp({
  text,
  unit,
  timeZone,
}: FormatUnixTimestampRequest): FormatUnixTimestampResult {
  const trimmed = text.trim();
  if (trimmed === '') return failure(EMPTY_MESSAGE);
  if (!NUMERIC_TIMESTAMP.test(trimmed)) return failure(NON_NUMERIC_MESSAGE);

  const value = Number(trimmed);
  if (!Number.isFinite(value)) return failure(OUT_OF_RANGE_MESSAGE);

  const resolvedUnit = resolveUnit(trimmed, unit);
  const epochMilliseconds = resolvedUnit === 'seconds' ? value * 1000 : value;
  if (!Number.isFinite(epochMilliseconds)) {
    return failure(OUT_OF_RANGE_MESSAGE);
  }

  const date = new Date(epochMilliseconds);
  if (Number.isNaN(date.getTime())) return failure(OUT_OF_RANGE_MESSAGE);

  return {
    ok: true,
    utcIso: date.toISOString(),
    utcLabel: formatInstant(date, 'UTC'),
    localLabel: formatInstant(date, timeZone),
    timeZone,
    unit: resolvedUnit,
    epochMilliseconds,
  };
}
