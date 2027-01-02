import type { AccessEmail } from '#source/client/access/access-client';
import type { Store } from '#source/client/app/store';
import type { StatusTone } from '#source/client/design-system/settings-window';
import type { AccessChange } from '#source/infrastructure/access-log';
import type { Profiles } from '#source/infrastructure/profile-permissions';

export type AccessState = {
  changes: ReadonlyArray<AccessChange>;
  emails: ReadonlyMap<string, AccessEmail>;
  hasFailed: boolean;
  isAllowed: boolean;
  isBusy: boolean;
  isClosed: boolean;
  isLoaded: boolean;
  profiles: Profiles;
  status: VisitStatus;
};

export type AccessVisit = Store<AccessState>;

type VisitStatus = { screen: string; text: string; tone: StatusTone };
