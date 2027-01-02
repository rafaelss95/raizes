import type { Environment } from '#source/infrastructure/cloudflare';
import { accessRules } from '#source/infrastructure/access-rules';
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
  return (await isOpenFile(environment, pathname))
    ? environment.ASSETS.fetch(request)
    : new Response(null, { status: HttpStatus.NOT_FOUND });
}

export function isOpenToGuests(pathname: string): boolean {
  return OPEN_FILE_PATTERN.test(pathname);
}

async function isOpenFile(environment: Environment, pathname: string): Promise<boolean> {
  const file = documentFileOf(pathname);
  if (file == null) {
    return isOpenToGuests(pathname);
  }
  const { documents } = await accessRules(environment);
  const reservedFiles = await chosenReservedFiles(environment);
  return (
    !reservedFiles.has(file) &&
    documents.some(({ files, isOpenToGuests: isOpen }) => isOpen && files.includes(file))
  );
}
