import type { Sheet } from '#source/client/windows/sheet';
import { WindowName } from '#source/client/app/open-windows';

export const kinshipSheet: Sheet = { element: 'kinship-modal', name: WindowName.KINSHIP };
export const peopleSheet: Sheet = { element: 'people-modal', name: WindowName.PEOPLE };
