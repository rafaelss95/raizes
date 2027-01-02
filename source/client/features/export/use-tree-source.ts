import { useMemo } from 'react';
import type { FileSource } from '#source/client/features/common/use-written-file';
import { dayKey } from '#source/client/controls/day-key';
import { gedcomFile } from '#source/client/export/gedcom-file';
import { exportFileName } from '#source/client/texts/export-texts';

const GEDCOM_TYPE = 'text/vnd.familysearch.gedcom';

export function useTreeSource(isShown: boolean): FileSource | null {
  return useMemo(() => (isShown ? treeSource(new Date()) : null), [isShown]);
}

function treeSource(today: Date): FileSource {
  const name = exportFileName(dayKey(today));
  return { name, type: GEDCOM_TYPE, write: () => Promise.resolve(gedcomFile(name, today)) };
}
