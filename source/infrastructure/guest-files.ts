import type { Environment } from '#source/infrastructure/cloudflare';
import { openDocuments } from '#source/client/guest/open-documents';
import { HttpStatus } from '#source/infrastructure/http-status';

const DOCUMENT_PATTERN = /^\/documents\/(?<id>doc-\d+)(?:-thumb)?\.webp$/u;
const GUEST_PAGE_PATH = '/guest/';
const HOME_PATH = '/';
const OPEN_FILE_PATTERN =
  /^\/(?:(?:assets|icons)\/[\w-]+(?:\.[\w-]+)+|apple-touch-icon\.png|favicon\.ico|manifest\.webmanifest|robots\.txt)$/u;

export function guestFile(
  environment: Environment,
  request: Request,
  pathname: string,
): Promise<Response> {
  if (pathname === HOME_PATH) {
    const page = new URL(GUEST_PAGE_PATH, request.url);
    return environment.ASSETS.fetch(new Request(page, request));
  }
  return isOpenToGuests(pathname)
    ? environment.ASSETS.fetch(request)
    : Promise.resolve(new Response(null, { status: HttpStatus.NOT_FOUND }));
}

export function isOpenToGuests(pathname: string): boolean {
  const documentId = DOCUMENT_PATTERN.exec(pathname)?.groups?.id;
  return OPEN_FILE_PATTERN.test(pathname) || (documentId != null && openDocuments.has(documentId));
}
