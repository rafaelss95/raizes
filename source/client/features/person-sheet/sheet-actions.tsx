import type { ReactNode } from 'react';
import { currentPermissions } from '#source/client/access/access-role';
import { canEditPerson } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { SideSheet } from '#source/client/design-system/side-sheet';
import { isGuest } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { panelCopy } from '#source/client/texts/panel-texts';

const MENU_GAP_IN_PIXELS = 6;

export function SheetActions({ personId }: SheetActionsProps): ReactNode {
  return (
    <SideSheet.Actions>
      <SideSheet.MenuButton
        onOpen={({ x, y }) =>
          pageAction('openPersonMenu')(personId, { x, y: y - MENU_GAP_IN_PIXELS })
        }
        part="more-from-panel"
      >
        {panelCopy.more}
      </SideSheet.MenuButton>
      {canSuggest(personId) ? (
        <Button
          label={panelCopy.suggest}
          onPress={() => pageAction('openSuggestion')(personId)}
          part="suggest-from-panel"
        >
          {panelCopy.shortSuggest}
        </Button>
      ) : null}
      {personId === viewState.rootId ? null : (
        <Button
          look={ButtonLook.PRIMARY}
          onPress={() => pageAction('viewAs')(personId)}
          part="view-from-here"
        >
          {panelCopy.viewAs(firstName(personId))}
        </Button>
      )}
    </SideSheet.Actions>
  );
}

function canSuggest(personId: string): boolean {
  return !isGuest() && currentPermissions().canSend && !canEditPerson(personId);
}

type SheetActionsProps = { personId: string };
