import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { familyWith } from '#tests/support/linked-family';
import { siteAssets } from '#tests/support/site-assets';
import { editOf } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, environmentFor, sendJson } from '#tests/support/worker-calls';

const oddFamily = familyWith({
  child: { birth: '02/03/2001' },
  father: { birth: '01/01/1970' },
  grandfather: { death: '01/02/1969' },
  mother: { birth: '05/06/1991' },
});
export const YOUNG_MOTHER_TITLE =
  'Clara do Bosque tinha cerca de 9 anos quando Ana Clara do Bosque Lago nasceu';
export const LATE_BIRTH_TITLE = 'Beto Lago nasceu depois da morte de Gil Lago Filho';

export async function correctMother(store: MemoryStore): Promise<void> {
  const fact = { card: '', place: '', proof: null };
  await sendJson(store, 'POST', '/api/tree-changes', {
    change: {
      ...editOf(
        'mother',
        { facts: { birth: { ...fact, text: '05/06/1991' } } },
        { facts: { birth: { ...fact, card: 'n. 1971', text: '05/06/1971' } } },
      ),
      kind: ChangeKind.EDIT,
    },
    email: ADMINISTRATOR_EMAIL,
    id: '00000001',
    suggestionId: '',
  });
}

export function watchedEnvironment(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Environment {
  return { ...environmentFor(store, email), ASSETS: siteAssets([], oddFamily) };
}
