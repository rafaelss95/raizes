const DOCUMENT_PATTERN = /^\/documents\/(?<id>doc-\d+)(?:-thumb)?\.webp$/u;

export function documentFileOf(pathname: string): string | null {
  return DOCUMENT_PATTERN.exec(pathname)?.groups?.id ?? null;
}
