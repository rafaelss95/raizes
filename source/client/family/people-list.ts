import type { Person } from '#source/client/family/family-types';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { family, personOf } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { normalizedText } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { kinshipCopy } from '#source/client/texts/kinship-texts';

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });

export function comparePeople(one: Person, other: Person): number {
  const { startPersonId } = family();
  return (
    Number(other.id === startPersonId) - Number(one.id === startPersonId) ||
    collator.compare(one.name, other.name)
  );
}

export function isPersonMatch(id: string, searchText: string): boolean {
  const { name } = personOf(id);
  return normalizedText(`${name} ${roleInList(id)}`).includes(normalizedText(searchText.trim()));
}

export function personRowHtml(id: string): string {
  const role = roleInList(id);
  const roleHtml = role.length === 0 ? '' : `<small>${escapedHtml(role)}</small>`;
  return `<span>${escapedHtml(personOf(id).name)}${roleHtml}</span><span class="multiselect-check" aria-hidden="true">✓</span>`;
}

export function roleInList(id: string): string {
  if (isViewer(id)) {
    return kinshipCopy.viewer;
  }
  return hasChosenStart() ? kinshipWithName(viewState.rootId, id) : '';
}
