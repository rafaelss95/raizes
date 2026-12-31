import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { valueAt } from '#source/infrastructure/json-values';
import { askSite, linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, listAt, RELATIVE_EMAIL } from '#tests/support/worker-calls';

async function heardIds(store: MemoryStore, email = RELATIVE_EMAIL): Promise<unknown> {
  const { body } = await askSite(store, '/api/updates', { email });
  return listAt(body, 'updates').map((update) => valueAt(update, 'id'));
}

test.each([
  { heard: ['general', 'north', 'letter'], personId: 'aunt' },
  { heard: ['general', 'south', 'record'], personId: 'mother' },
  { heard: ['general', 'north', 'south', 'record', 'letter'], personId: 'child' },
])('tells $personId only about their own branches', async ({ heard, personId }) => {
  await expect(heardIds(linkedStore(personId))).resolves.toStrictEqual(heard);
});

test('tells another administrator no more than their own branch', async () => {
  await expect(heardIds(linkedStore('aunt', AccessProfile.ADMINISTRATOR))).resolves.toStrictEqual([
    'general',
    'north',
    'letter',
  ]);
});

test('tells only the general news to an e-mail without a person', async () => {
  await expect(heardIds(memoryStore())).resolves.toStrictEqual(['general']);
});

test('tells the owner everything', async () => {
  await expect(heardIds(memoryStore(), ADMINISTRATOR_EMAIL)).resolves.toStrictEqual([
    'general',
    'north',
    'south',
    'record',
    'letter',
  ]);
});
