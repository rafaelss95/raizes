import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { changeAccess, linkPerson, loadAccessEmails } from '#source/client/access/access-client';
import { currentProfile, setAccessRole } from '#source/client/access/access-role';
import { openAccess, startAccess } from '#source/client/access/access-window';
import { viewState } from '#source/client/app/view-state';
import { menuState } from '#source/client/controls/menu-state';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessAnswerTexts, accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts, branchesChangedText } from '#source/client/texts/access-texts';
import { previewText, profileTexts, switchTexts } from '#source/client/texts/profile-texts';
import { AccessAction } from '#source/infrastructure/access-log';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { ReservedReach, startProfiles } from '#source/infrastructure/profile-permissions';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { roleAs } from '#tests/support/access-role';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FAMILY_SCREEN = 'profile-family';
const previewBar = { part: 'preview-bar' };

function turn(name: string, isOn: boolean): void {
  const control = controlLike({ data: { switch: name } });
  Object.assign(control, { checked: isOn });
  control.fire('change');
}

async function open(screen: string): Promise<void> {
  openAccess(screen);
  await settledAnswers();
}

beforeEach(async () => {
  openWholePage();
  await settledAnswers();
  startAccess();
  serveWorker(ADMINISTRATOR_EMAIL);
  setAccessRole(roleAs(AccessProfile.OWNER, true));
});

afterEach(() => {
  for (const button of controlsLike({ inside: { role: 'dialog' }, part: 'close' })) {
    button.fire('click');
  }
});

test('counts the people of each profile and saves what one can do', async () => {
  await linkPerson(RELATIVE_EMAIL, 'aunt');
  await open('profiles');
  const body = controlOf('access-body');
  expect(body.textContent).toContain(accessProfileTexts[AccessProfile.ADMINISTRATOR]);
  press({ data: { accessOpen: FAMILY_SCREEN } });
  expect(body.textContent).toContain('Eva do Bosque');
  turn('canReview', true);
  const { value } = controlOf('access-reserved');
  expect(value).toBe(ReservedReach.CITED);
  press({ data: { accessSave: anyValue } });
  await settledAnswers();
  expect(controlOf('access-status').textContent).toBe(profileTexts.saved);
  const { profiles } = await loadAccessEmails();
  expect(profiles.family).toStrictEqual({
    ...startProfiles.family,
    canEdit: true,
    canReview: true,
  });
  press({ data: { accessBack: anyValue } });
  press({ data: { accessBack: anyValue } });
  press({ data: { accessOpen: 'log' } });
  await settledAnswers();
  expect(body.textContent).toContain(switchTexts.canReview.label);
});

test('says that the log is empty before the first change', async () => {
  await open('log');
  expect(controlOf('access-body').textContent).toContain(accessLogTexts.empty);
  expect(controlOf('access-body').textContent).toContain(accessLogTexts.emptyHint);
});

test('shows the site as a profile before saving it, and comes back to the choices', async () => {
  await linkPerson(RELATIVE_EMAIL, 'aunt');
  await changeAccess(RELATIVE_EMAIL, { dayCount: null, profile: AccessProfile.ADMINISTRATOR });
  await open('profile-administrator');
  turn('canSeeHistory', false);
  press({ data: { accessPreview: anyValue } });
  const [bar] = controlsLike(previewBar);
  const name = accessProfileTexts[AccessProfile.ADMINISTRATOR];
  expect(bar?.textContent).toContain(previewText(name, 'Eva do Bosque'));
  expect(currentProfile()).toBe(AccessProfile.ADMINISTRATOR);
  expect(viewState.rootId).toBe('aunt');
  expect(menuState.current().adminItems.flatMap(({ windows }) => windows)).toStrictEqual([
    'suggestions',
    'alerts',
  ]);
  press({ inside: previewBar, role: 'button' });
  await settledAnswers();
  expect(controlsLike(previewBar)).toHaveLength(0);
  expect(currentProfile()).toBe(AccessProfile.OWNER);
  expect(viewState.rootId).toBe('child');
  expect(
    controlsLike({ attributes: { checked: anyValue }, data: { switch: 'canSeeHistory' } }),
  ).toHaveLength(0);
  expect(
    controlsLike({ attributes: { checked: anyValue }, data: { switch: 'canReview' } }),
  ).toHaveLength(1);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  press({ data: { accessSave: anyValue } });
  await settledAnswers();
  expect(controlOf('access-status').textContent).toBe(accessAnswerTexts.failure);
  turn('canSeeHistory', true);
});

test('reads the list again only with the button, and keeps it when the answer fails', async () => {
  await open('');
  const [body, status] = [controlOf('access-body'), controlOf('access-status')];
  await changeAccess(RELATIVE_EMAIL, { dayCount: 1, profile: AccessProfile.GUEST });
  const guestName = accessProfileTexts[AccessProfile.GUEST];
  expect(body.textContent).not.toContain(guestName);
  press({ data: { accessRefresh: anyValue } });
  expect(status.textContent).toBe(accessTexts.refreshing);
  await settledAnswers();
  expect(status.textContent).toBe(accessTexts.refreshed);
  expect(body.textContent).toContain(guestName);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  press({ data: { accessRefresh: anyValue } });
  await settledAnswers();
  expect(status.textContent).toBe(accessAnswerTexts.failure);
  expect(body.textContent).toContain(guestName);
});

test('chooses the branches of an administrator, and the log names them', async () => {
  const entry = {
    email: RELATIVE_EMAIL,
    id: 'cousin',
    personId: 'aunt',
    profile: AccessProfile.ADMINISTRATOR,
  };
  const change = {
    action: AccessAction.BRANCHES,
    by: ADMINISTRATOR_EMAIL,
    createdAt: '2026-03-04T15:00:00.000Z',
    email: RELATIVE_EMAIL,
    value: 'lago,bosque',
  };
  const answer = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ emails: [entry], log: [change], ok: true })),
  );
  vi.stubGlobal('fetch', answer);
  await open('cousin');
  const control = controlLike({ data: { branch: 'lago' } });
  Object.assign(control, { checked: true });
  control.fire('change');
  await vi.waitFor(() =>
    expect(controlOf('access-status').textContent).toBe(
      branchesChangedText('Eva do Bosque', 'Lago e Bosque'),
    ),
  );
  expect(answer).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ body: '{"branches":["lago","bosque"]}' }),
  );
  press({ data: { accessBack: anyValue } });
  press({ data: { accessOpen: 'log' } });
  expect(controlOf('access-body').textContent).toContain('Ramos que administra: Lago e Bosque');
});
