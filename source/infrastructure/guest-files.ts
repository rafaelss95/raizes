import type { Environment } from '#source/infrastructure/cloudflare';
import { openDocuments } from '#source/client/guest/open-documents';
import { documentFileOf } from '#source/infrastructure/document-file';
import { chosenReservedFiles } from '#source/infrastructure/documents';
import { guestPage } from '#source/infrastructure/guest-page';
import { HttpStatus } from '#source/infrastructure/http-status';

const HOME_PATH = '/';
const OPEN_FILE_PATTERN =
  /^\/(?:documents\/portrait-\d+\.webp|(?:assets|icons)\/[\w-]+(?:\.[\w-]+)+|apple-touch-icon\.png|favicon\.ico|manifest\.webmanifest|robots\.txt)$/u;

export async function guestFile(
  environment: Environment,
  request: Request,
  pathname: string,
): Promise<Response> {
  if (pathname === HOME_PATH) {
    return guestPage(environment, request);
  }
  const file = documentFileOf(pathname);
  const reservedFiles = await chosenReservedFiles(environment);
  const isClosed = file != null && reservedFiles.has(file);
  return isOpenToGuests(pathname) && !isClosed
    ? environment.ASSETS.fetch(request)
    : new Response(null, { status: HttpStatus.NOT_FOUND });
}

export function isOpenToGuests(pathname: string): boolean {
  const documentId = documentFileOf(pathname);
  return OPEN_FILE_PATTERN.test(pathname) || (documentId != null && openDocuments.has(documentId));
}
