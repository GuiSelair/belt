import { describe, expect, it } from 'vitest';

import {
  formatUnixTimestamp,
  type UnixTimestampUnit,
} from './formatUnixTimestamp';

const TIME_ZONE = 'America/Sao_Paulo';

function format(text: string, unit: UnixTimestampUnit = 'auto') {
  return formatUnixTimestamp({ text, unit, timeZone: TIME_ZONE });
}

function instantLabel(epochMilliseconds: number, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeStyle: 'long',
    timeZone,
  }).format(new Date(epochMilliseconds));
}

function success(
  epochMilliseconds: number,
  unit: 'seconds' | 'milliseconds',
  utcIso: string,
) {
  return {
    ok: true as const,
    utcIso,
    utcLabel: instantLabel(epochMilliseconds, 'UTC'),
    localLabel: instantLabel(epochMilliseconds, TIME_ZONE),
    timeZone: TIME_ZONE,
    unit,
    epochMilliseconds,
  };
}

describe('formatUnixTimestamp', () => {
  it('reads a second-based timestamp', () => {
    expect(format('1700000000')).toEqual(
      success(1_700_000_000_000, 'seconds', '2023-11-14T22:13:20.000Z'),
    );
    expect(format('+1700000000')).toEqual(
      success(1_700_000_000_000, 'seconds', '2023-11-14T22:13:20.000Z'),
    );
    expect(format('  1700000000\n')).toEqual(
      success(1_700_000_000_000, 'seconds', '2023-11-14T22:13:20.000Z'),
    );
  });

  it('reads a millisecond timestamp', () => {
    expect(format('1700000000123', 'milliseconds')).toEqual(
      success(1_700_000_000_123, 'milliseconds', '2023-11-14T22:13:20.123Z'),
    );
  });

  it('detects seconds and milliseconds in auto mode', () => {
    expect(format('1700000000')).toEqual(
      success(1_700_000_000_000, 'seconds', '2023-11-14T22:13:20.000Z'),
    );
    expect(format('999999999999')).toEqual(
      success(999_999_999_999_000, 'seconds', '+033658-09-27T01:46:39.000Z'),
    );
    expect(format('1000000000000')).toEqual(
      success(1_000_000_000_000, 'milliseconds', '2001-09-09T01:46:40.000Z'),
    );
    expect(format('1700000000123')).toEqual(
      success(1_700_000_000_123, 'milliseconds', '2023-11-14T22:13:20.123Z'),
    );
  });

  it('keeps fractional seconds and milliseconds', () => {
    expect(format('1700000000.5')).toEqual(
      success(1_700_000_000_500, 'seconds', '2023-11-14T22:13:20.500Z'),
    );
    expect(format('1700000000123.9', 'milliseconds')).toEqual(
      success(1_700_000_000_123.9, 'milliseconds', '2023-11-14T22:13:20.123Z'),
    );
  });

  it('reads timestamps before 1970', () => {
    expect(format('-1')).toEqual(
      success(-1000, 'seconds', '1969-12-31T23:59:59.000Z'),
    );
    expect(format('-1.5')).toEqual(
      success(-1500, 'seconds', '1969-12-31T23:59:58.500Z'),
    );
    expect(format('-1700000000123')).toEqual(
      success(-1_700_000_000_123, 'milliseconds', '1916-02-18T01:46:39.877Z'),
    );
  });

  it('lets a forced unit override auto detection', () => {
    expect(format('1700000000123', 'seconds')).toEqual(
      success(1_700_000_000_123_000, 'seconds', '+055840-11-08T22:15:23.000Z'),
    );
    expect(format('1700000000', 'milliseconds')).toEqual(
      success(1_700_000_000, 'milliseconds', '1970-01-20T16:13:20.000Z'),
    );
  });

  it('rejects empty, non-numeric, infinite and out-of-range values', () => {
    expect(format('')).toEqual({
      ok: false,
      error: { message: 'Paste a UNIX timestamp.' },
    });
    expect(format('   ')).toEqual({
      ok: false,
      error: { message: 'Paste a UNIX timestamp.' },
    });
    expect(format('abc')).toEqual({
      ok: false,
      error: { message: 'This is not a numeric UNIX timestamp.' },
    });
    expect(format('1.2.3')).toEqual({
      ok: false,
      error: { message: 'This is not a numeric UNIX timestamp.' },
    });
    expect(format('1e10')).toEqual({
      ok: false,
      error: { message: 'This is not a numeric UNIX timestamp.' },
    });
    expect(format('+')).toEqual({
      ok: false,
      error: { message: 'This is not a numeric UNIX timestamp.' },
    });
    expect(format('9'.repeat(400))).toEqual({
      ok: false,
      error: { message: 'This timestamp is outside the valid date range.' },
    });
    expect(format(`-${'9'.repeat(400)}`)).toEqual({
      ok: false,
      error: { message: 'This timestamp is outside the valid date range.' },
    });
    expect(format('8640000000000000')).toEqual(
      success(
        8_640_000_000_000_000,
        'milliseconds',
        '+275760-09-13T00:00:00.000Z',
      ),
    );
    expect(format('8640000000000001')).toEqual({
      ok: false,
      error: { message: 'This timestamp is outside the valid date range.' },
    });
    expect(format('-8640000000000001')).toEqual({
      ok: false,
      error: { message: 'This timestamp is outside the valid date range.' },
    });
  });
});
