import type { Discovery } from '#source/client/family/family-types';
import { currentViewerId } from '#source/client/app/viewer';
import { family } from '#source/client/family/family-store';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { provenPath } from '#source/client/family/proven-path';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/stories-texts';

const emptyCard: DiscoveryCard = {
  account: '',
  documentIds: [],
  label: '',
  personIds: [],
  text: '',
  title: '',
  warnings: [],
};

export function cardOf(changes: Partial<DiscoveryCard>): DiscoveryCard {
  const card = { ...emptyCard, ...changes };
  const { personIds, warnings } = card;
  const kinship = kinshipWarning(personIds);
  return { ...card, warnings: kinship == null ? warnings : [...warnings, kinship] };
}

export function toldCard(discovery: Discovery): DiscoveryCard {
  const { account = '', documentIds, label, personIds, text, title, warning } = discovery;
  const warnings = warning == null ? [] : [warning];
  return cardOf({ account, documentIds, label, personIds, text, title, warnings });
}

function isWeakFrom(fromId: string, personId: string): boolean | null {
  const path = provenPath(fromId, personId);
  return path == null
    ? null
    : path.some(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
}

function kinshipWarning(personIds: ReadonlyArray<string>): string | null {
  const viewerId = currentViewerId();
  const { startPersonId } = family();
  const { weakKinship, weakKinshipOf, weakKinshipWithViewer, weakKinshipWithViewerOf } =
    discoveriesTexts;
  const ofViewer = personIds.filter((id) => viewerId != null && isWeakFrom(viewerId, id) === true);
  if (ofViewer.length > 0) {
    return ofViewer.length === personIds.length
      ? weakKinshipWithViewer
      : weakKinshipWithViewerOf(namesOf(ofViewer));
  }
  const ofFamily = personIds.filter(
    (id) =>
      (viewerId == null || isWeakFrom(viewerId, id) == null) &&
      isWeakFrom(startPersonId, id) === true,
  );
  if (ofFamily.length === 0) {
    return null;
  }
  return ofFamily.length === personIds.length ? weakKinship : weakKinshipOf(namesOf(ofFamily));
}

function namesOf(personIds: ReadonlyArray<string>): string {
  const { people } = family();
  const names = personIds.map((id) => people.find((person) => person.id === id)?.name ?? '');
  return listedText(names);
}

export type DiscoveryCard = {
  account: string;
  documentIds: ReadonlyArray<string>;
  label: string;
  personIds: ReadonlyArray<string>;
  text: string;
  title: string;
  warnings: ReadonlyArray<string>;
};
