import type { ReactNode } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { EditWindow } from '#source/client/features/tree-changes/edit-view';
import { useEditorAccess } from '#source/client/features/tree-changes/editor-access';
import { editStore } from '#source/client/tree-changes/edit-flow';

const openAccess = { failure: null };

export function EditScreen({ value }: ScreenProps): ReactNode {
  const { openNumber, suggestion } = useStore(editStore);
  return suggestion == null ? (
    <CheckedEdit key={openNumber} personId={value} />
  ) : (
    <EditWindow access={openAccess} key={openNumber} personId={value} suggestion={suggestion} />
  );
}

function CheckedEdit({ personId }: CheckedEditProps): ReactNode {
  const { startId } = useStore(editStore);
  const { access } = useEditorAccess(WindowName.EDIT, startId);
  return <EditWindow access={access} personId={personId} suggestion={null} />;
}

type CheckedEditProps = { personId: string };
