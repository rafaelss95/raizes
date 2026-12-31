import type { Discovery } from '#source/client/family/family-types';
import { currentViewerId } from '#source/client/app/viewer';
import { family } from '#source/client/family/family-store';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { provenPath } from '#source/client/family/proven-path';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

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
  const { weakKinship, weakKinshipWithViewer } = discoveriesTexts;
  for (const personId of personIds) {
    const ofViewer = viewerId == null ? null : isWeakFrom(viewerId, personId);
    if (ofViewer === true) {
      return weakKinshipWithViewer;
    }
    if (ofViewer == null && isWeakFrom(startPersonId, personId) === true) {
      return weakKinship;
    }
  }
  return null;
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
