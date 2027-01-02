import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useStore } from '#source/client/app/use-store';
import { viewState } from '#source/client/app/view-state';
import { closeMenu, menuStore } from '#source/client/context-menu/menu-store';
import { PersonAction } from '#source/client/context-menu/person-action';
import { runPersonAction } from '#source/client/context-menu/person-actions';
import { ActionIconName } from '#source/client/design-system/action-icon';
import { PointMenu } from '#source/client/design-system/point-menu';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import { actionText } from '#source/client/texts/context-menu-texts';

const icons = {
  [PersonAction.ABSENCE]: ActionIconName.BROKEN_TREE,
  [PersonAction.DESCENDANTS]: ActionIconName.TREE,
  [PersonAction.DOSSIER]: ActionIconName.FOLDER,
  [PersonAction.FAMILY_SHEET]: ActionIconName.SHEET,
  [PersonAction.KINSHIP]: ActionIconName.PEOPLE,
  [PersonAction.LINK]: ActionIconName.LINK,
  [PersonAction.PERSON]: ActionIconName.PERSON_CARD,
  [PersonAction.SUGGEST]: ActionIconName.PEN,
  [PersonAction.TREE_3D]: ActionIconName.CUBE,
  [PersonAction.VIEW_AS]: ActionIconName.EYE,
} satisfies Record<PersonAction, ActionIconName>;

export function ContextMenu(): ReactNode {
  const { actions, isOpen, personId, point } = useStore(menuStore);
  if (personId == null) {
    return null;
  }
  return (
    <PointMenu.Root
      detail={kinshipLabel(viewState.rootId, personId)}
      isOpen={isOpen}
      onClose={closeMenu}
      point={point}
      title={personOf(personId).name}
    >
      {actions.map((action) => (
        <PointMenu.Action
          icon={icons[action]}
          key={action}
          onClick={() => {
            flushSync(closeMenu);
            runPersonAction(action, personId);
          }}
        >
          {actionText(action, firstName(personId))}
        </PointMenu.Action>
      ))}
    </PointMenu.Root>
  );
}
