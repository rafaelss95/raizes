import { AccessProfile } from '#source/infrastructure/access-profile';
import { isRecord, valueAt } from '#source/infrastructure/json-values';

export enum ReservedReach {
  ALL = 'all',
  BRANCH = 'branch',
  CITED = 'cited',
}

export const switchNames = ['canSend', 'canEdit', 'canReview', 'canSeeHistory'] as const;
export const ownerPermissions: Permissions = {
  canEdit: true,
  canReview: true,
  canSeeHistory: true,
  canSend: true,
  reservedReach: ReservedReach.ALL,
};
export const closedPermissions: Permissions = {
  canEdit: false,
  canReview: false,
  canSeeHistory: false,
  canSend: false,
  reservedReach: ReservedReach.CITED,
};
export const startProfiles: Profiles = {
  [AccessProfile.ADMINISTRATOR]: { ...ownerPermissions, reservedReach: ReservedReach.BRANCH },
  [AccessProfile.FAMILY]: { ...closedPermissions, canSend: true },
};
export const configurableProfiles = [AccessProfile.ADMINISTRATOR, AccessProfile.FAMILY] as const;
const reservedReaches = Object.values(ReservedReach);

export function permissionsIn(profiles: Profiles, profile: AccessProfile | null): Permissions {
  if (profile == null) {
    return closedPermissions;
  }
  switch (profile) {
    case AccessProfile.ADMINISTRATOR:
    case AccessProfile.FAMILY:
      return profiles[profile];
    case AccessProfile.GUEST:
      return closedPermissions;
    case AccessProfile.OWNER:
      return ownerPermissions;
  }
}

export function hasManagement({ canEdit, canReview, canSeeHistory }: Permissions): boolean {
  return canEdit || canReview || canSeeHistory;
}

export function permissionsOrNull(value: unknown): Permissions | null {
  const reservedReach = reservedReachOrNull(valueAt(value, 'reservedReach'));
  if (
    reservedReach == null ||
    switchNames.some((name) => typeof valueAt(value, name) !== 'boolean')
  ) {
    return null;
  }
  const isOn = (name: SwitchName): boolean => valueAt(value, name) === true;
  return {
    canEdit: isOn('canEdit'),
    canReview: isOn('canReview') && isOn('canEdit'),
    canSeeHistory: isOn('canSeeHistory'),
    canSend: isOn('canSend'),
    reservedReach,
  };
}

export function configurableProfileOrNull(value: unknown): ConfigurableProfile | null {
  return configurableProfiles.find((name) => name === value) ?? null;
}

export function profilesFrom(value: unknown): Profiles {
  const written = isRecord(value) ? value : {};
  const { administrator, family } = startProfiles;
  return {
    [AccessProfile.ADMINISTRATOR]:
      permissionsOrNull(written[AccessProfile.ADMINISTRATOR]) ?? administrator,
    [AccessProfile.FAMILY]: permissionsOrNull(written[AccessProfile.FAMILY]) ?? family,
  };
}

export function reservedReachOrNull(value: unknown): ReservedReach | null {
  return reservedReaches.find((reach) => reach === value) ?? null;
}

export type ConfigurableProfile = (typeof configurableProfiles)[number];

export type Permissions = Readonly<Record<SwitchName, boolean>> & ReservedPermission;

export type Profiles = Readonly<Record<ConfigurableProfile, Permissions>>;

type ReservedPermission = { readonly reservedReach: ReservedReach };

export type SwitchName = (typeof switchNames)[number];
