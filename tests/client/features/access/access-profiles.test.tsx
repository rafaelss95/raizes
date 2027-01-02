import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { changeAccess, linkPerson, loadAccessEmails } from '#source/client/access/access-client';
import { currentProfile } from '#source/client/access/access-role';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { menuState } from '#source/client/controls/menu-state';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessAnswerTexts, accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts } from '#source/client/texts/access-texts';
import { adminMenuTexts } from '#source/client/texts/controls-texts';
import {
  previewText,
  profileTexts,
  reservedReachTexts,
  switchTexts,
} from '#source/client/texts/profile-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { ReservedReach, startProfiles } from '#source/infrastructure/profile-permissions';
import {
  choose,
  openAccess,
  pressRow,
  serveFailure,
  startAccessPage,
  statusText,
} from '#tests/client/access/fakes/access-page';
import { settled } from '#tests/client/windows/screen-page';
import { buttonNamed, pressAndWait, windowText } from '#tests/client/windows/served-screen';
import { RELATIVE_EMAIL } from '#tests/support/worker-calls';

const ADMINISTRATOR_NAME = accessProfileTexts[AccessProfile.ADMINISTRATOR];
const BACK = new RegExp(accessTexts.back, 'u');

function switchNamed(label: string): HTMLElement {
  return screen.getByRole('switch', { name: new RegExp(label, 'u') });
}

beforeEach(() => startAccessPage());

test('counts the people of each profile and saves what one can do', async () => {
  await linkPerson(RELATIVE_EMAIL, 'aunt');
  await openAccess('profiles');
  expect(windowText()).toContain(ADMINISTRATOR_NAME);
  await pressRow(new RegExp(accessProfileTexts[AccessProfile.FAMILY], 'u'));
  expect(windowText()).toContain('Eva do Bosque');
  expect(buttonNamed(profileTexts.save)).toBeDisabled();
  await settled(() => switchNamed(switchTexts.canReview.label).click());
  expect(switchNamed(switchTexts.canEdit.label)).toBeChecked();
  expect(screen.getByRole('combobox', { name: profileTexts.reserved })).toHaveTextContent(
    reservedReachTexts[ReservedReach.CITED],
  );
  await choose(profileTexts.reserved, new RegExp(reservedReachTexts[ReservedReach.BRANCH], 'u'));
  await pressRow(BACK);
  expect(windowText()).toContain(profileTexts.unsaved);
  await pressRow(new RegExp(accessProfileTexts[AccessProfile.FAMILY], 'u'));
  await pressAndWait(profileTexts.save);
  expect(statusText()).toBe(profileTexts.saved);
  expect(buttonNamed(profileTexts.save)).toBeDisabled();
  const { profiles } = await loadAccessEmails();
  expect(profiles.family).toStrictEqual({
    ...startProfiles.family,
    canEdit: true,
    canReview: true,
    reservedReach: ReservedReach.BRANCH,
  });
  await pressRow(BACK);
  await pressRow(BACK);
  await pressAndWait(accessLogTexts.title);
  expect(windowText()).toContain(switchTexts.canReview.label);
});

test('says that the log is empty before the first change', async () => {
  await openAccess('log');
  expect(windowText()).toContain(accessLogTexts.empty);
  expect(windowText()).toContain(accessLogTexts.emptyHint);
});

test('shows the site as a profile before saving it, and comes BACK to the choices', async () => {
  const setRootPerson = vi.fn<(id: string) => void>();
  registerPageActions({ setRootPerson });
  const { rootId } = viewState;
  await linkPerson(RELATIVE_EMAIL, 'aunt');
  await changeAccess(RELATIVE_EMAIL, { dayCount: null, profile: AccessProfile.ADMINISTRATOR });
  await openAccess('profile-administrator');
  await settled(() => switchNamed(switchTexts.canSeeHistory.label).click());
  await pressAndWait(profileTexts.preview);
  const bar = screen.getByTestId('notice-bar');
  expect(within(bar).getByRole('status')).toHaveTextContent(
    previewText(ADMINISTRATOR_NAME, 'Eva do Bosque'),
  );
  expect(within(bar).getByRole('button')).toHaveFocus();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(currentProfile()).toBe(AccessProfile.ADMINISTRATOR);
  expect(setRootPerson).toHaveBeenLastCalledWith('aunt');
  const menuItems = menuState.current().adminItems.map(({ label }) => label);
  expect(menuItems).toContain(adminMenuTexts.suggestions);
  expect(menuItems).not.toContain(adminMenuTexts.history);
  await pressAndWait(profileTexts.returnToProfile);
  expect(screen.queryByTestId('notice-bar')).not.toBeInTheDocument();
  expect(currentProfile()).toBe(AccessProfile.OWNER);
  expect(setRootPerson).toHaveBeenLastCalledWith(rootId);
  expect(switchNamed(switchTexts.canSeeHistory.label)).not.toBeChecked();
  expect(switchNamed(switchTexts.canReview.label)).toBeChecked();
  serveFailure();
  await pressAndWait(profileTexts.save);
  expect(statusText()).toBe(accessAnswerTexts.failure);
  await settled(() => switchNamed(switchTexts.canSeeHistory.label).click());
  expect(buttonNamed(profileTexts.save)).toBeDisabled();
});
