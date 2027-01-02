const HEADER_TEXT = '/9j/wAARCABAADADAREAAhEAAxEA/9k=';

export function tinyJpeg(): Blob {
  return new Blob([Buffer.from(HEADER_TEXT, 'base64')], { type: 'image/jpeg' });
}
