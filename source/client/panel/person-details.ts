import type { Person } from '#source/client/family/family-types';
import { HelpTopic } from '#source/client/controls/help-button';
import { isHalfSibling } from '#source/client/family/blood-kinship';
import { countWithWord } from '#source/client/family/count-words';
import { isGuest, personOf } from '#source/client/family/family-store';
import { RelationshipKind } from '#source/client/family/family-types';
import { siblingNote } from '#source/client/family/link-doubt';
import { isWeakSibling, weakSiblingLevel } from '#source/client/family/link-level';
import {
  childrenOutsideMarriages,
  marriagesOf,
  marriagesOutsideList,
} from '#source/client/family/marriages';
import { firstName } from '#source/client/family/names';
import { partnerGroups } from '#source/client/family/partner-groups';
import { weakestOf } from '#source/client/family/path-level';
import {
  areCompanions,
  areFormerSpouses,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { detailsOutsideMarriages } from '#source/client/family/told-marriages';
import { twinIds, twinWord } from '#source/client/family/twins';
import { escapedHtml } from '#source/client/page/dom';
import { ancestorNumberLines } from '#source/client/panel/ancestor-number-lines';
import { chipsHtml } from '#source/client/panel/chips';
import { confidenceLines, notesOutsideParentage } from '#source/client/panel/confidence-lines';
import { detailLineHtml, explainedLineHtml } from '#source/client/panel/detail-line';
import { factLines, isToldInFact } from '#source/client/panel/fact-lines';
import { filiationLines } from '#source/client/panel/filiation-lines';
import { godchildLines } from '#source/client/panel/godparent-lines';
import { kinshipLines } from '#source/client/panel/kinship-lines';
import { marriageLines } from '#source/client/panel/marriage-lines';
import { placesHtml } from '#source/client/panel/place-lines';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { capitalized, listedText } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';
import { twinTexts } from '#source/client/texts/twin-texts';

const COUNT_PATTERN = /^\d+ /u;
const DOUBTS_PLACE = '<div data-element="doubts" hidden></div>';
const LEVEL_MOVES_PLACE = '<div data-element="level-moves" hidden></div>';

export function personDetailsHtml(person: Person): string {
  const marriages = marriagesOf(person);
  const children = childrenOutsideMarriages(person, marriages);
  return [
    isClosedToGuest(person)
      ? knownParentLines(person)
      : [
          kinshipLines(person.id),
          ancestorNumberLines(person.id),
          factLines(person, marriages.length === 0),
          parentLines(person),
          confidenceLines(person),
          LEVEL_MOVES_PLACE,
          filiationLines(person),
        ].flat(),
    DOUBTS_PLACE,
    marriages.length === 0 ? partnerLines(person) : marriageLines(marriages),
    marriagesOutsideList(person, marriages).map(({ text }) =>
      detailLineHtml(panelCopy.marriage, escapedHtml(text)),
    ),
    childrenLine(children),
    twinLine(person),
    siblingLine(person),
    godchildLines(person),
    htmlLines(
      panelCopy.notes,
      notesOutsideParentage(person).map((note) => escapedHtml(note)),
    ),
    detailsOutsideMarriages(person, marriages.length > 0).flatMap((detail) =>
      isToldInFact(person, detail) ? [] : [detailLineHtml(detail.label, escapedHtml(detail.text))],
    ),
    placeLines(person),
  ]
    .flat()
    .join('');
}

function childrenLine(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  if (ids.length === 0) {
    return [];
  }
  const label = relativeWord(ids, panelCopy.sonWords, panelCopy.daughterWords);
  return [explainedLineHtml(HelpTopic.CHILDREN, label, chipsHtml(ids))];
}

export function isClosedToGuest({ isDeceased }: Person): boolean {
  return isGuest() && isDeceased !== true;
}

function knownParentLines({ father, mother }: Person): ReadonlyArray<string> {
  return [
    father == null ? [] : [detailLineHtml(panelCopy.father, chipsHtml([father]))],
    mother == null ? [] : [detailLineHtml(panelCopy.mother, chipsHtml([mother]))],
  ].flat();
}

function parentLines(person: Person): ReadonlyArray<string> {
  const { father, isMotherUndisclosed, mother } = person;
  const missingMother =
    isMotherUndisclosed === true ? panelCopy.undisclosedMother : panelCopy.unidentifiedMother;
  return [
    detailLineHtml(
      panelCopy.father,
      father == null ? panelCopy.unidentifiedFather : chipsHtml([father]),
    ),
    detailLineHtml(panelCopy.mother, mother == null ? missingMother : chipsHtml([mother])),
  ];
}

function partnerLines({ id, relationships }: Person): ReadonlyArray<string> {
  const spouses = relationships.flatMap(({ kind, partnerId }) =>
    partnerId == null || kind === RelationshipKind.COMPANION ? [] : [partnerId],
  );
  const former = spouses.filter((spouse) => areFormerSpouses(id, spouse));
  const current = spouses.filter((spouse) => !former.includes(spouse));
  const companions = partnerIds(id).filter((other) => areCompanions(id, other));
  return [
    [current, former].flatMap((ids) =>
      partnerGroups(id, ids).map((group) => detailLineHtml(group.label, chipsHtml(group.ids))),
    ),
    partnerGroups(id, companions).map((group) =>
      detailLineHtml(
        group.label,
        `${chipsHtml(group.ids)}<div class="partnership-note">${panelCopy.partnershipNote}</div>`,
      ),
    ),
  ].flat();
}

function placeLines({ places = [] }: Person): ReadonlyArray<string> {
  const others = places.filter(({ fact }) => fact == null);
  return others.length === 0
    ? []
    : [detailLineHtml(panelCopy.places, placesHtml(others, panelCopy.places))];
}

function relativeLine(
  ids: ReadonlyArray<string>,
  masculine: readonly [string, string],
  feminine: readonly [string, string],
): ReadonlyArray<string> {
  if (ids.length === 0) {
    return [];
  }
  return [detailLineHtml(relativeWord(ids, masculine, feminine), chipsHtml(ids))];
}

function relativeWord(
  ids: ReadonlyArray<string>,
  masculine: readonly [string, string],
  feminine: readonly [string, string],
): string {
  return capitalized(countWithWord(ids, masculine, feminine).replace(COUNT_PATTERN, ''));
}

function siblingIds(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => personOf(parent).children);
  const known = [...new Set(ofParents)].filter((child) => child !== id);
  return [known, siblingsWithoutParents(id)].flat();
}

function siblingLine(person: Person): ReadonlyArray<string> {
  const ids = siblingIds(person.id);
  const isTold = siblingNote(person) != null;
  const weak = ids.filter((sibling) => !isTold && isWeakSibling(person.id, sibling));
  const levels = weak.flatMap((sibling) => weakSiblingLevel(person.id, sibling) ?? []);
  const { halfSiblingWords, halfSisterWords, siblingWords, sisterWords } = panelCopy;
  const isHalf = (sibling: string): boolean => isHalfSibling(person.id, sibling);
  const wholeIds = ids.filter((sibling) => !isHalf(sibling));
  const lines = [
    relativeLine(wholeIds, siblingWords, sisterWords),
    relativeLine(
      ids.filter((sibling) => isHalf(sibling)),
      halfSiblingWords,
      halfSisterWords,
    ),
  ].flat();
  const names = listedText(weak.map((sibling) => firstName(sibling)));
  const words = confidenceTexts.siblingLevel(names, confidenceTexts.levels[weakestOf(levels)]);
  return weak.length === 0
    ? lines
    : [
        lines,
        detailLineHtml('', `<div class="partnership-note">${escapedHtml(words)}</div>`),
      ].flat();
}

function twinLine({ id }: Person): ReadonlyArray<string> {
  const word = twinWord(id);
  return word == null
    ? []
    : [detailLineHtml(capitalized(twinTexts.twinOf(word)), chipsHtml(twinIds(id)))];
}

function htmlLines(label: string, htmls: ReadonlyArray<string>): ReadonlyArray<string> {
  return htmls.map((html, index) => detailLineHtml(index === 0 ? label : '', html));
}
