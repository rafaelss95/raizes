import type { BucketStore, Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { copyKindOf, manualName } from '#source/infrastructure/backups/copy-names';
import { restoreCopy } from '#source/infrastructure/backups/restore-copy';
import { storeCopy } from '#source/infrastructure/backups/store-copy';
import { storedCopies } from '#source/infrastructure/backups/stored-copies';
import { HttpStatus } from '#source/infrastructure/http-status';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { BACKUPS_PATH } from '#source/infrastructure/wire-format';

export async function handleBackups(
  environment: Environment,
  request: Request,
  pathname: string,
): Promise<Response> {
  const { BACKUPS: bucket } = environment;
  if (bucket == null) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.backups.setupMissing);
  }
  if (pathname === BACKUPS_PATH && request.method === 'GET') {
    return successResponse({ copies: await storedCopies(bucket) });
  } else if (pathname === BACKUPS_PATH && request.method === 'POST') {
    return copyNow(environment, bucket, request);
  }
  const name = pathname.slice(BACKUPS_PATH.length + 1);
  if (request.method !== 'POST' || copyKindOf(name) == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
  }
  await sentBody(request);
  return successResponse(await restoreCopy(environment, bucket, name, new Date()));
}

async function copyNow(
  environment: Environment,
  bucket: BucketStore,
  request: Request,
): Promise<Response> {
  await sentBody(request);
  if ((await storeCopy(environment, bucket, manualName(new Date()))) == null) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.backups.tooManyFiles);
  }
  return successResponse({ copies: await storedCopies(bucket) });
}
