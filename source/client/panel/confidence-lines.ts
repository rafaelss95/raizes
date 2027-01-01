import type { Person } from '#source/client/family/family-types';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { adminLockHtml } from '#source/client/access/admin-badge';
import { linkDoubt, parentsNote, siblingNote } from '#source/client/family/link-doubt';
import {
  isWeakSibling,
  LinkLevel,
  parentageLevel,
  parentLevel,
  weakSiblingLevel,
} from '#source/client/family/link-level';
import { parentSide } from '#source/client/family/link-words';
import { firstName } from '#source/client/family/names';
import { weakestOf } from '#source/client/family/path-level';
import { parentIds, siblingsWithoutParents } from '#source/client/family/relatives';
import { levelButtonHtml } from '#source/client/levels/levels-markup';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

export function confidenceLines(person: Person): ReadonlyArray<string> {
  return [parentageLines(person), siblingLines(person)].flat();
}

export function notesOutsideParentage(person: Person): ReadonlyArray<string> {
  const told = weakerLevel(person.id) == null ? null : parentsNote(person);
  const toldOfSiblings = weakSiblings(person.id).length === 0 ? null : siblingNote(person);
  return person.notes.filter((note) => note !== told && note !== toldOfSiblings);
}

export function parentageHtml(person: Person, level: LinkLevel): string {
  const doubt = linkDoubt(person);
  const note = parentsNote(person);
  const told = note == null ? '' : reasonHtml(null, note);
  return `${levelsHtml(person, level)}${doubt == null ? told : doubtHtml(doubt)}`;
}

function doubtHtml({ missing, reason }: Doubt): string {
  return [
    reasonHtml(confidenceTexts.why, reason),
    missing.length === 0 ? '' : reasonHtml(confidenceTexts.missing, missing),
  ].join('');
}

function levelsHtml(person: Person, level: LinkLevel): string {
  const { id } = person;
  const parents = parentIds(id).map((parentId) => ({
    own: parentLevel(parentId, id) ?? level,
    side: parentSide(id, parentId),
  }));
  if (new Set(parents.map(({ own }) => own)).size <= 1) {
    return levelButtonHtml(id, level, confidenceTexts.levels[level]);
  }
  return parents
    .map(({ own, side }) =>
      levelButtonHtml(id, own, confidenceTexts.parentLevel(side, confidenceTexts.levels[own])),
    )
    .join('');
}

function parentageLines(person: Person): ReadonlyArray<string> {
  const level = weakerLevel(person.id);
  if (level == null) {
    return [];
  }
  const removal = linkDoubt(person) == null ? '' : unlinkHtml();
  return [detailLineHtml(confidenceTexts.parents, `${parentageHtml(person, level)}${removal}`)];
}

function reasonHtml(label: string | null, text: string): string {
  const labelHtml = label == null ? '' : `<b class="link-reason-title">${label}:</b> `;
  return `<div class="link-reason">${labelHtml}${escapedHtml(text)}</div>`;
}

function siblingLines(person: Person): ReadonlyArray<string> {
  const note = siblingNote(person);
  const weak = weakSiblings(person.id);
  if (note == null || weak.length === 0) {
    return [];
  }
  const names = listedText(weak.map((id) => firstName(id)));
  const level = weakestOf(weak.flatMap((id) => weakSiblingLevel(person.id, id) ?? []));
  const words = confidenceTexts.siblingLevel(names, confidenceTexts.levels[level]);
  const doubt = doubtHtml(confidenceTexts.doubtIn(note));
  return [
    detailLineHtml(
      confidenceTexts.siblings,
      `${levelButtonHtml(person.id, level, words)}${doubt}${unlinkHtml()}`,
    ),
  ];
}

function unlinkHtml(): string {
  return `<button class="button unlink-link" data-editor-only data-element="unlink-from-panel" type="button">${confidenceTexts.unlink}${adminLockHtml()}</button>`;
}

function weakSiblings(id: string): ReadonlyArray<string> {
  return siblingsWithoutParents(id).filter((siblingId) => isWeakSibling(id, siblingId));
}

function weakerLevel(id: string): LinkLevel | null {
  const level = parentageLevel(id);
  switch (level) {
    case LinkLevel.DOCUMENT:
      return null;
    case LinkLevel.FAMILY:
    case LinkLevel.PROBABLE:
    case LinkLevel.VERY_PROBABLE:
      return level;
    case null:
      return null;
  }
}
