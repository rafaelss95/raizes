import type {
  ConfigurableProfile,
  Permissions,
  SwitchName,
} from '#source/infrastructure/profile-permissions';
import { FORWARD_ICON, fieldHtml, optionHtml } from '#source/client/access/access-parts';
import { escapedHtml } from '#source/client/page/dom';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  peopleCountText,
  profileSummary,
  profileTexts,
  reservedReachTexts,
  switchTexts,
} from '#source/client/texts/profile-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  configurableProfileOrNull,
  ReservedReach,
  switchNames,
} from '#source/infrastructure/profile-permissions';

export const LOG_SCREEN = 'log';
export const PROFILES_SCREEN = 'profiles';
const nestedNames: ReadonlySet<SwitchName> = new Set(['canReview']);
const PROFILE_SEPARATOR = '-';
const PROFILE_SCREEN = 'profile';

export function chosenPermissions(
  permissions: Permissions,
  name: SwitchName,
  isOn: boolean,
): Permissions {
  const chosen = { ...permissions, [name]: isOn };
  switch (name) {
    case 'canEdit':
      return { ...chosen, canReview: chosen.canReview && isOn };
    case 'canReview':
      return { ...chosen, canEdit: chosen.canEdit || isOn };
    case 'canSeeHistory':
    case 'canSend':
      return chosen;
  }
}

export function profileFootHtml(hasChanges: boolean): string {
  const disabled = hasChanges ? '' : ' disabled';
  return `<div class="access-actions"><button class="access-button" data-access-preview data-tone="secondary" type="button">${profileTexts.preview}</button><button class="access-button" data-access-save data-tone="primary" type="button"${disabled}>${profileTexts.save}</button></div>`;
}

export function profileHtml(
  { reservedReach, ...switches }: Permissions,
  names: ReadonlyArray<string>,
): string {
  const options = Object.values(ReservedReach)
    .toReversed()
    .map((reach) => optionHtml(reach, reservedReachTexts[reach], reach === reservedReach));
  const rows = switchNames.map((name) => switchHtml(name, switches[name]));
  return `<div class="access-people"><b>${peopleCountText(names.length)}</b><span class="access-detail">${escapedHtml(names.join(', '))}</span></div><div class="access-switches">${rows.join('')}</div>${fieldHtml('reserved', profileTexts.reserved, options.join(''))}<p class="access-note">${profileTexts.everyone}</p>`;
}

export function profileOfScreen(shown: string): ConfigurableProfile | null {
  const [start, name] = shown.split(PROFILE_SEPARATOR);
  return start === PROFILE_SCREEN ? configurableProfileOrNull(name) : null;
}

export function profilesHtml(profiles: ReadonlyArray<ShownProfile>, guestCount: number): string {
  const rows = profiles.map(({ count, isDraft, name, permissions }) => {
    const summary = isDraft ? profileTexts.unsaved : profileSummary(name, permissions);
    return `<li class="access-item"><button class="access-row" data-access-open="${screenOf(name)}" id="access-row-${screenOf(name)}" type="button">${aboutHtml(accessProfileTexts[name], summary)}${countHtml(count)}${FORWARD_ICON}</button></li>`;
  });
  return `<p class="access-note">${profileTexts.note}</p><ul class="access-list">${fixedHtml(accessProfileTexts[AccessProfile.OWNER], profileTexts.ownerNote)}${rows.join('')}${fixedHtml(accessProfileTexts[AccessProfile.GUEST], profileTexts.guestNote, countHtml(guestCount))}</ul>`;
}

export function managementLinksHtml(): string {
  return `<div class="access-links">${linkHtml(PROFILES_SCREEN, profileTexts.title)}${linkHtml(LOG_SCREEN, accessLogTexts.title)}</div>`;
}

function countHtml(count: number): string {
  return `<span aria-label="${peopleCountText(count)}" class="access-badge" role="img">${String(count)}</span>`;
}

function linkHtml(screen: string, title: string): string {
  return `<button class="access-link" data-access-open="${screen}" id="access-row-${screen}" type="button">${title}${FORWARD_ICON}</button>`;
}

function aboutHtml(title: string, text: string): string {
  return `<span class="access-about"><span class="access-name">${title}</span><span class="access-detail">${text}</span></span>`;
}

function fixedHtml(title: string, text: string, count = ''): string {
  return `<li class="access-item access-fixed">${aboutHtml(title, text)}${count}${lockIconHtml('access-lock')}</li>`;
}

export function screenOf(name: AccessProfile): string {
  return [PROFILE_SCREEN, name].join(PROFILE_SEPARATOR);
}

function switchHtml(name: SwitchName, isOn: boolean): string {
  const { hint, label } = switchTexts[name];
  return `<label class="access-switch"${nestedNames.has(name) ? ' data-nested' : ''}>${aboutHtml(label, hint)}<input class="switch" data-switch="${name}" id="access-${name}" role="switch" type="checkbox"${isOn ? ' checked' : ''} /></label>`;
}

export type ShownProfile = {
  count: number;
  isDraft: boolean;
  name: ConfigurableProfile;
  permissions: Permissions;
};
