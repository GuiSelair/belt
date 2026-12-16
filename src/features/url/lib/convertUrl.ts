export type UrlDirection = 'encode' | 'decode';

export interface ConvertUrlRequest {
  text: string;
  direction: UrlDirection;
}

export interface UrlConvertError {
  message: string;
}

export type ConvertUrlResult =
  { ok: true; output: string } | { ok: false; error: UrlConvertError };

export function convertUrl({
  text,
  direction,
}: ConvertUrlRequest): ConvertUrlResult {
  if (text.trim() === '') {
    return { ok: false, error: { message: 'Paste a URL first.' } };
  }

  try {
    const output = direction === 'encode' ? encodeURI(text) : decodeURI(text);
    return { ok: true, output };
  } catch (error) {
    if (error instanceof URIError) {
      return {
        ok: false,
        error: { message: 'This URL contains an invalid escape sequence.' },
      };
    }
    throw error;
  }
}
