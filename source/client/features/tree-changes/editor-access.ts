import { useCallback } from 'react';
import type { WindowName } from '#source/client/app/open-windows';
import { loadRole } from '#source/client/access/access-client';
import { canEditPerson } from '#source/client/access/edit-right';
import { closeWindow } from '#source/client/app/open-windows';
import { useAnswer } from '#source/client/app/use-answer';

export function useEditorAccess(name: WindowName, personId: string): EditorAccess {
  const load = useCallback(async () => {
    const { failure } = await loadRole();
    if (failure == null && !canEditPerson(personId)) {
      closeWindow(name);
      return null;
    }
    return { failure };
  }, [name, personId]);
  const { answer, askAgain } = useAnswer(load);
  return { access: answer, askAgain };
}

type Access = { failure: string | null };

export type EditorAccess = { access: Access | null; askAgain: () => void };
