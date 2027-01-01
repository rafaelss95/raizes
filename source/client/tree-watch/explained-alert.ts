import type { Family } from '#source/client/family/family-types';
import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import { explainsAlert } from '#source/client/texts/tree-watch-texts';

export function isExplained(alert: TreeAlert, { people }: Family): boolean {
  const ids = new Set(alert.personIds);
  const notes = people.flatMap((person) => (ids.has(person.id) ? person.notes : []));
  return notes.some((note) => explainsAlert(note, alert));
}
