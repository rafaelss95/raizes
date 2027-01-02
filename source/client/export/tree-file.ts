import type { FileSource } from '#source/client/features/common/use-written-file';
import { Store } from '#source/client/app/store';

export const treeFile = new Store<FileSource | null>(null);
