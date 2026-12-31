import { expect, test } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { Permissions } from '#source/infrastructure/profile-permissions';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { startProfiles } from '#source/infrastructure/profile-permissions';
import { askSite, linkedStore } from '#tests/support/member-site';
import { birthEdit } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const edit = { body: { change: birthEdit, id: '00000001', suggestionId: '' }, method: 'POST' };
const suggestion = {
  body: { acao: 'corrigir', autor: 'Eva', mensagem: 'Hello', pessoaId: 'aunt', pessoaNome: 'X' },
  method: 'POST',
};

function change(
  store: MemoryStore,
  profile: string,
  body: JsonRecord,
  email = ADMINISTRATOR_EMAIL,
): Promise<WorkerAnswer> {
  return askSite(store, `/api/access-profiles/${profile}`, { body, email, method: 'PUT' });
}

test('changes what everyone with a profile can do', async () => {
  const store = linkedStore('aunt');
  const family = { ...startProfiles.family, canEdit: true };
  const saved = await change(store, AccessProfile.FAMILY, family);
  const role = await askSite(store, '/api/access');
  const edited = await askSite(store, '/api/tree-changes', edit);
  const history = await askSite(store, '/api/tree-history');
  expect(saved.body).toMatchObject({ profiles: { ...startProfiles, family } });
  expect(role.body).toMatchObject({ permissions: family, profile: AccessProfile.FAMILY });
  expect(edited.response.status).toBe(HttpStatus.SUCCESS);
  expect(history.text).toContain(copy.access.profileRefusal);
});

test.each<[keyof Permissions, string, object]>([
  ['canEdit', '/api/tree-changes', edit],
  ['canReview', '/api/sugestoes', {}],
  ['canReview', '/api/research', {}],
  ['canSeeHistory', '/api/tree-history', {}],
  ['canSend', '/api/sugestoes', suggestion],
])('refuses without %s the route %s', async (name, path, question) => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const before = await askSite(store, path, question);
  await change(store, AccessProfile.ADMINISTRATOR, {
    ...startProfiles.administrator,
    [name]: false,
  });
  const after = await askSite(store, path, question);
  expect(before.response.ok).toBe(true);
  expect(after.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(after.text).toContain(copy.access.profileRefusal);
});

test('lets only the owner change a profile, and never their own or the one of guests', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const { administrator } = startProfiles;
  const other = await change(store, AccessProfile.ADMINISTRATOR, administrator, RELATIVE_EMAIL);
  expect(other.response.status).toBe(HttpStatus.UNAUTHORIZED);
  for (const profile of [AccessProfile.GUEST, AccessProfile.OWNER]) {
    const { response } = await change(store, profile, administrator);
    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
  }
  const invalid = await change(store, AccessProfile.FAMILY, { canEdit: true });
  expect(invalid.response.status).toBe(HttpStatus.BAD_REQUEST);
  const reading = await askSite(store, '/api/access-profiles/family', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(reading.response.status).toBe(HttpStatus.NOT_FOUND);
});
