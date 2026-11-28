export const SHARE_CODE_PARAM = 'code';

function bytesToBinary(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return binary;
}

/** UTF-8 in base64url, so the code survives in a query string. */
export function encodeShareCode(code: string): string {
  const binary = bytesToBinary(new TextEncoder().encode(code));
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

export function decodeShareCode(value: string | null): string | null {
  if (!value) return null;

  try {
    const base64 = value.replaceAll('-', '+').replaceAll('_', '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
