import { useEffect } from 'react';
import type { FileSource } from '#source/client/features/common/use-written-file';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { treeFile } from '#source/client/export/tree-file';

export function useTreeSource(isShown: boolean): FileSource | null {
  const source = useStore(treeFile);
  useEffect(() => {
    if (isShown) {
      pageAction('showFileExport')();
    }
    return (): void => treeFile.change(null);
  }, [isShown]);
  return isShown ? source : null;
}
