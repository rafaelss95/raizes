import type { EvidenceStrength } from '#source/client/family/evidence-strength';
import type { Person } from '#source/client/family/family-types';
import type { PathLink } from '#source/client/family/proven-path';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { adminLockHtml } from '#source/client/access/admin-badge';
import { currentViewerId } from '#source/client/app/viewer';
import { evidenceButtonHtml } from '#source/client/evidence/evidence-markup';
import { documentLabel } from '#source/client/family/document-label';
import { parentageStrength } from '#source/client/family/evidence-strength';
import { family, isGuest, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { linkDoubt, parentsNote, siblingNote } from '#source/client/family/link-doubt';
import {
  isWeakLinkBetween,
  isWeakSibling,
  LinkLevel,
  parentageLevel,
  parentLevel,
} from '#source/client/family/link-level';
import { parentSide } from '#source/client/family/link-words';
import { firstName } from '#source/client/family/names';
import { pathStartId } from '#source/client/family/path-level';
import { provenPath } from '#source/client/family/proven-path';
import { byGender, parentIds, siblingsWithoutParents } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { proofText } from '#source/client/panel/facts';
import { sourceHtml } from '#source/client/panel/source-links';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

const NAME_GOES_ON_PATTERN = /^\s*\p{L}/u;

export function confidenceLines(person: Person): ReadonlyArray<string> {
  return [parentageLines(person), siblingLines(person), pathLines(person.id)].flat();
}

export function notesOutsideParentage(person: Person): ReadonlyArray<string> {
  const told = parentageLevel(person.id) == null ? null : parentsNote(person);
  const toldOfSiblings = weakSiblings(person.id).length === 0 ? null : siblingNote(person);
  return person.notes.filter((note) => note !== told && note !== toldOfSiblings);
}

function doubtHtml({ missing, reason }: Doubt): string {
  return [
    reasonHtml(confidenceTexts.why, reason),
    missing.length === 0 ? '' : reasonHtml(confidenceTexts.missing, missing),
  ].join('');
}

function isRecordOf(source: string, record: string): boolean {
  const [, ...rest] = source.toLowerCase().split(record);
  return rest.length > 0 && !NAME_GOES_ON_PATTERN.test(rest.join(record));
}

function levelHtml(
  isProbable: boolean,
  words: string,
  strength: EvidenceStrength | null = null,
): string {
  const line = isProbable ? 'dashed-line' : 'solid-line';
  const button = isProbable && strength != null ? evidenceButtonHtml(strength) : '';
  return `<div class="link-level"><span class="${line}" aria-hidden="true"></span><b class="link-level-name">${words}</b>${button}</div>`;
}

function levelsHtml(person: Person, level: LinkLevel): string {
  const { familyParent, id } = person;
  const strength = parentageStrength(person);
  if (familyParent == null || level !== LinkLevel.PROBABLE) {
    return levelHtml(level === LinkLevel.PROBABLE, confidenceTexts.levels[level], strength);
  }
  return parentIds(id)
    .map((parentId) => {
      const own = parentLevel(parentId, id) ?? level;
      const words = confidenceTexts.levels[own];
      const line = confidenceTexts.parentLevel(parentSide(id, parentId), words);
      return levelHtml(own === LinkLevel.PROBABLE, line, strength);
    })
    .join('');
}

function parentageLines(person: Person): ReadonlyArray<string> {
  const level = parentageLevel(person.id);
  if (level == null) {
    return [];
  }
  const doubt = linkDoubt(person);
  const reasons = doubt == null ? parentageReasonHtml(person) : doubtHtml(doubt);
  const removal = doubt == null ? '' : unlinkHtml();
  return [
    detailLineHtml(confidenceTexts.heading, `${levelsHtml(person, level)}${reasons}${removal}`),
  ];
}

function parentageReasonHtml(person: Person): string {
  const { parentageProof, proof } = person;
  const note = parentsNote(person);
  const record = note == null ? recordSource(person) : null;
  return record == null
    ? reasonHtml(null, note ?? parentageProofText(parentageProof ?? proof))
    : `<div class="link-reason">${sourceHtml(record)}</div>`;
}

function parentageProofText(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
    case Proof.CERTIFICATE:
      return proofText(proof);
    case Proof.DOCUMENT:
      return confidenceTexts.documentReason;
    case Proof.FAMILY:
      return confidenceTexts.familyReason;
    case Proof.INDEXED:
    case Proof.ORIGINAL:
    case Proof.PROBABLE:
      return proofText(proof);
  }
}

function pathLines(id: string): ReadonlyArray<string> {
  const viewerId = currentViewerId();
  const startId = pathStartId();
  const links = (provenPath(startId, id) ?? []).filter(
    ({ childId }) => parentageLevel(childId) != null,
  );
  if (links.length === 0) {
    return [];
  }
  const label =
    startId === viewerId
      ? confidenceTexts.pathToViewer
      : confidenceTexts.pathTo(firstName(startId));
  const weak = links.filter(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
  const familyCount = links.filter(
    ({ childId, parentId }) => parentLevel(parentId, childId) === LinkLevel.FAMILY,
  ).length;
  const count =
    weak.length === 0
      ? confidenceTexts.provenPath(links.length - familyCount, familyCount)
      : confidenceTexts.weakPath(weak.length, links.length);
  const chips = weak.map((link) => weakLinkHtml(link)).join('');
  const listHtml = weak.length === 0 ? '' : `<div class="chips">${chips}</div>`;
  const guestHtml = isGuest() ? `<div class="link-reason">${confidenceTexts.guestPath}</div>` : '';
  return [detailLineHtml(label, `<div>${count}</div>${listHtml}${guestHtml}`)];
}

function reasonHtml(label: string | null, text: string): string {
  const labelHtml = label == null ? '' : `<b class="link-reason-title">${label}:</b> `;
  return `<div class="link-reason">${labelHtml}${escapedHtml(text)}</div>`;
}

function recordSource({ id, name, sources = [] }: Person): string | null {
  const labels = new Set(
    family().documents.flatMap((document) => {
      const isOwn = document.ownerIds.includes(id);
      return isOwn && confidenceTexts.isBirthRecord(document.kind) ? [documentLabel(document)] : [];
    }),
  );
  const records = confidenceTexts.birthSourcesOf(name);
  return (
    sources.find((source) => labels.has(source)) ??
    sources.find((source) => records.some((record) => isRecordOf(source, record))) ??
    null
  );
}

function siblingLines(person: Person): ReadonlyArray<string> {
  const note = siblingNote(person);
  const weak = weakSiblings(person.id);
  if (note == null || weak.length === 0) {
    return [];
  }
  const names = listedText(weak.map((id) => firstName(id)));
  const words = confidenceTexts.siblingLevel(names, confidenceTexts.levels[LinkLevel.PROBABLE]);
  const doubt = doubtHtml(confidenceTexts.doubtIn(note));
  return [
    detailLineHtml(confidenceTexts.heading, `${levelHtml(true, words)}${doubt}${unlinkHtml()}`),
  ];
}

function unlinkHtml(): string {
  return `<button class="button unlink-link" data-editor-only data-element="unlink-from-panel" type="button">${confidenceTexts.unlink}${adminLockHtml()}</button>`;
}

function weakLinkHtml({ childId, parentId }: PathLink): string {
  const level = parentageLevel(childId) ?? LinkLevel.PROBABLE;
  const text = confidenceTexts.linkBetween(
    personOf(childId).name,
    byGender(childId, confidenceTexts.childOf),
    personOf(parentId).name,
  );
  const reason = linkDoubt(personOf(childId))?.reason ?? null;
  const words = confidenceTexts.weakLink(confidenceTexts.levels[level], reason);
  return `<button class="chip weak-link" type="button" data-go-to="${childId}"><span>${escapedHtml(text)}</span><small class="weak-link-level">${escapedHtml(words)}</small></button>`;
}

function weakSiblings(id: string): ReadonlyArray<string> {
  return siblingsWithoutParents(id).filter((siblingId) => isWeakSibling(id, siblingId));
}
