import type { CopyKind } from '#source/infrastructure/backups/copy-names';
import type { BucketStore } from '#source/infrastructure/cloudflare';
import {
  bucketObjects,
  COPIES_FOLDER,
  COPY_EXTENSION,
} from '#source/infrastructure/backups/bucket';
import { copyKindOf } from '#source/infrastructure/backups/copy-names';

export async function storedCopies(bucket: BucketStore): Promise<ReadonlyArray<StoredCopy>> {
  const objects = await bucketObjects(bucket, COPIES_FOLDER);
  return objects
    .flatMap(({ key, uploaded }) => {
      const name = key.slice(COPIES_FOLDER.length, -COPY_EXTENSION.length);
      const kind = copyKindOf(name);
      return kind == null ? [] : [{ createdAt: uploaded.toISOString(), kind, name }];
    })
    .toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
}

export type StoredCopy = { createdAt: string; kind: CopyKind; name: string };
