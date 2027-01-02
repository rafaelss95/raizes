import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessState } from '#source/client/access/access-state';
import type { AccessProfile } from '#source/infrastructure/access-profile';
import type { ConfigurableProfile } from '#source/infrastructure/profile-permissions';
import { AccessReach } from '#source/client/access/access-state';
import { configurableProfileOrNull } from '#source/infrastructure/profile-permissions';

export enum PlaceKind {
  ENTRY = 'entry',
  GUEST = 'guest',
  LIST = 'list',
  LOG = 'log',
  NEW = 'new',
  PROFILE = 'profile',
  PROFILES = 'profiles',
}

export const LIST_SCREEN = '';
export const LOG_SCREEN = 'log';
export const NEW_SCREEN = 'new';
export const PROFILES_SCREEN = 'profiles';
const PROFILE_SCREEN = 'profile';
const PROFILE_SEPARATOR = '-';
const fixedPlaces: ReadonlyMap<string, AccessPlace> = new Map([
  [LOG_SCREEN, { kind: PlaceKind.LOG }],
  [NEW_SCREEN, { kind: PlaceKind.NEW }],
  [PROFILES_SCREEN, { kind: PlaceKind.PROFILES }],
]);
const listPlace = { kind: PlaceKind.LIST } as const;

export function isListIn(state: AccessState, shown: string): boolean {
  return placeIn(state, shown) === listPlace;
}

export function placeBefore({ kind }: AccessPlace): string | null {
  switch (kind) {
    case PlaceKind.ENTRY:
      return LIST_SCREEN;
    case PlaceKind.GUEST:
    case PlaceKind.LIST:
      return null;
    case PlaceKind.LOG:
    case PlaceKind.NEW:
      return LIST_SCREEN;
    case PlaceKind.PROFILE:
      return PROFILES_SCREEN;
    case PlaceKind.PROFILES:
      return LIST_SCREEN;
  }
}

export function placeIn({ emails, isLoaded, reach }: AccessState, shown: string): AccessPlace {
  if (!isLoaded) {
    return listPlace;
  } else if (reach === AccessReach.GUESTS) {
    return { kind: PlaceKind.GUEST };
  }
  const entry = emails.get(shown);
  const profile = profileOfScreen(shown);
  if (entry != null) {
    return { entry, kind: PlaceKind.ENTRY };
  }
  return profile == null
    ? (fixedPlaces.get(shown) ?? listPlace)
    : { kind: PlaceKind.PROFILE, profile };
}

export function screenIn(state: AccessState, value: string): string {
  const isFirst = state.reach === AccessReach.GUESTS || isListIn(state, value);
  return state.isLoaded && isFirst ? LIST_SCREEN : value;
}

export function screenOf(name: AccessProfile): string {
  return [PROFILE_SCREEN, name].join(PROFILE_SEPARATOR);
}

function profileOfScreen(shown: string): ConfigurableProfile | null {
  const [start, name] = shown.split(PROFILE_SEPARATOR);
  return start === PROFILE_SCREEN ? configurableProfileOrNull(name) : null;
}

export type AccessPlace = EntryPlace | PlainPlace | ProfilePlace;

type EntryPlace = { entry: AccessEmail; kind: PlaceKind.ENTRY };

type PlainPlace = {
  kind: PlaceKind.GUEST | PlaceKind.LIST | PlaceKind.LOG | PlaceKind.NEW | PlaceKind.PROFILES;
};

type ProfilePlace = { kind: PlaceKind.PROFILE; profile: ConfigurableProfile };
