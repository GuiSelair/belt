export type QueryArrayStyle = 'repeat' | 'comma' | 'space' | 'pipe';

export interface QueryParam {
  id: string;
  key: string;
  values: string[];
}

export interface QueryPlacementError {
  message: string;
}

export type ApplyQueryResult =
  | { ok: true; text: string }
  | { ok: false; text: string; error: QueryPlacementError };

const QUERY_BASE = 'https://belt.local';
const PLACEMENT_MESSAGE = 'This text has no place to put a query string.';

const JOINED_SEPARATOR: Record<Exclude<QueryArrayStyle, 'repeat'>, string> = {
  comma: ',',
  space: '%20',
  pipe: '|',
};

function toUrl(text: string): URL | null {
  try {
    return new URL(text);
  } catch {
    if (!text.startsWith('/') && !text.startsWith('?')) return null;
    try {
      return new URL(text, QUERY_BASE);
    } catch {
      return null;
    }
  }
}

function groupSearchParams(search: URLSearchParams): QueryParam[] {
  const order: QueryParam[] = [];
  const byKey = new Map<string, QueryParam>();

  for (const [key, value] of search) {
    const existing = byKey.get(key);
    if (existing) {
      existing.values.push(value);
      continue;
    }

    const entry: QueryParam = {
      id: `query-${order.length}`,
      key,
      values: [value],
    };
    byKey.set(key, entry);
    order.push(entry);
  }

  return order;
}

export function parseQuery(text: string): QueryParam[] {
  const url = toUrl(text);
  if (!url) return [];
  return groupSearchParams(url.searchParams);
}

function valuesOf(param: QueryParam) {
  return param.values.length > 0 ? param.values : [''];
}

function serializeRepeat(key: string, values: string[]) {
  const search = new URLSearchParams();
  for (const value of values) search.append(key, value);
  return search.toString();
}

function serializeJoined(key: string, values: string[], separator: string) {
  const encodedKey = encodeURIComponent(key);
  const encodedValue = values
    .map((value) => encodeURIComponent(value))
    .join(separator);
  return `${encodedKey}=${encodedValue}`;
}

function serializeParam(param: QueryParam, style: QueryArrayStyle) {
  const values = valuesOf(param);
  if (style === 'repeat') return serializeRepeat(param.key, values);
  return serializeJoined(param.key, values, JOINED_SEPARATOR[style]);
}

function serializeQuery(params: readonly QueryParam[], style: QueryArrayStyle) {
  return params
    .filter((param) => param.key !== '')
    .map((param) => serializeParam(param, style))
    .join('&');
}

function replaceQuery(text: string, query: string) {
  const hashIndex = text.indexOf('#');
  const beforeHash = hashIndex === -1 ? text : text.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : text.slice(hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const withoutQuery =
    queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  if (query === '') return `${withoutQuery}${hash}`;
  return `${withoutQuery}?${query}${hash}`;
}

export function applyQuery(
  text: string,
  params: readonly QueryParam[],
  style: QueryArrayStyle = 'repeat',
): ApplyQueryResult {
  const query = serializeQuery(params, style);
  if (toUrl(text)) return { ok: true, text: replaceQuery(text, query) };
  if (!text.includes('?')) {
    return { ok: true, text: query === '' ? text : `${text}?${query}` };
  }
  return {
    ok: false,
    text,
    error: { message: PLACEMENT_MESSAGE },
  };
}
