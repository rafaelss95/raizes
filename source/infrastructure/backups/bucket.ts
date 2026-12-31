import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { BucketPage, BucketStore } from '#source/infrastructure/cloudflare';
import { KEPT_MONTH_COUNT, monthOf } from '#source/infrastructure/backups/copy-names';

const MAXIMUM_DELETION_COUNT = 1000;
export const COPIES_FOLDER = 'copies/';
export const COPY_EXTENSION = '.json';
export const FILES_FOLDER = 'files/';

export async function bucketObjects(
  bucket: BucketStore,
  prefix: string,
): Promise<BucketPage['objects']> {
  const pages: BucketPage['objects'][] = [];
  let cursor: string | null = null;
  do {
    const page: BucketPage = await bucket.list({ prefix, ...(cursor != null && { cursor }) });
    pages.push(page.objects);
    cursor = page.truncated ? (page.cursor ?? null) : null;
  } while (cursor != null);
  return pages.flat();
}

export function copyPath(name: string): string {
  return `${COPIES_FOLDER}${name}${COPY_EXTENSION}`;
}

export async function removeOldMonths(bucket: BucketStore, now: Date): Promise<void> {
  const oldest = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - KEPT_MONTH_COUNT);
  for (const folder of [COPIES_FOLDER, FILES_FOLDER]) {
    const objects = await bucketObjects(bucket, folder);
    const old = objects.flatMap(({ key }) => {
      const start = monthStart(key.slice(folder.length));
      return start != null && start.getTime() < oldest ? [key] : [];
    });
    for (let start = 0; start < old.length; start += MAXIMUM_DELETION_COUNT) {
      await bucket.delete(old.slice(start, start + MAXIMUM_DELETION_COUNT));
    }
  }
}

function monthStart(name: string): Date | null {
  return instantOrNull(`${monthOf(name)}-01T00:00:00.000Z`);
}
