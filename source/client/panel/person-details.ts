import type { Person, PersonPlace } from '#source/client/family/family-types';
import { countWithWord } from '#source/client/family/count-words';
import { isGuest, isKnownPerson, personOf } from '#source/client/family/family-store';
import {
  areFormerSpouses,
  byGender,
  parentIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { FactField, birthLabel, factHtml, parentageHtml } from '#source/client/panel/facts';
import { panelCopy } from '#source/client/texts/panel-texts';

const COUNT_PATTERN = /^\d+ /u;
const MAP_ADDRESS = 'https://www.google.com/maps/search/?api=1&query=';
const MAP_PIN =
  '<svg class="place-pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.200" r="2.300"/></svg>';

export function detailLineHtml(label: string, valueHtml: string): string {
  return `<div class="detail-line"><div class="detail-label">${escapedHtml(label)}</div><div class="detail-value">${valueHtml}</div></div>`;
}

export function personDetailsHtml(person: Person): string {
  return [
    isClosedToGuest(person)
      ? knownParentLines(person)
      : [factLines(person), parentLines(person)].flat(),
    partnerLines(person),
    relativeLine(person.children, panelCopy.sonWords, panelCopy.daughterWords),
    relativeLine(siblingIds(person.id), panelCopy.siblingWords, panelCopy.sisterWords),
    textLines(panelCopy.notes, person.notes),
    textLines(
      (person.sources ?? []).length > 1 ? panelCopy.sources : panelCopy.source,
      person.sources ?? [],
    ),
    (person.details ?? []).map(({ label, text }) => detailLineHtml(label, escapedHtml(text))),
    placeLines(person.places ?? []),
  ]
    .flat()
    .join('');
}

function chipsHtml(ids: ReadonlyArray<string>): string {
  const chips = ids.map(
    (id) =>
      `<button class="chip" type="button" data-go-to="${id}">${escapedHtml(personOf(id).name)}</button>`,
  );
  return `<div class="chips">${chips.join('')}</div>`;
}

function deathLines(person: Person): ReadonlyArray<string> {
  if (person.death != null) {
    return [detailLineHtml(panelCopy.death, factHtml(person, FactField.DEATH))];
  }
  return person.isDeceased === true
    ? [detailLineHtml(panelCopy.death, panelCopy.unknownDeath)]
    : [];
}

function factLines(person: Person): ReadonlyArray<string> {
  const { baptism, birth, marriage, registry } = person;
  const birthHtml = birth == null ? panelCopy.unknownBirth : factHtml(person, FactField.BIRTH);
  return [
    optionalLine(panelCopy.registry, registry),
    detailLineHtml(birthLabel(person), birthHtml),
    optionalLine(panelCopy.baptism, baptism),
    optionalLine(panelCopy.marriage, marriage),
    deathLines(person),
  ].flat();
}

function isClosedToGuest({ isDeceased }: Person): boolean {
  return isGuest() && isDeceased !== true;
}

function knownParentLines({ father, mother }: Person): ReadonlyArray<string> {
  return [
    father == null ? [] : [detailLineHtml(panelCopy.father, chipsHtml([father]))],
    mother == null ? [] : [detailLineHtml(panelCopy.mother, chipsHtml([mother]))],
  ].flat();
}

function optionalLine(label: string, text: string | undefined): ReadonlyArray<string> {
  return text == null ? [] : [detailLineHtml(label, escapedHtml(text))];
}

function parentLines(person: Person): ReadonlyArray<string> {
  const { father, isMotherUndisclosed, mother } = person;
  const missingMother =
    isMotherUndisclosed === true ? panelCopy.undisclosedMother : panelCopy.unidentifiedMother;
  const parentage = parentageHtml(person);
  return [
    detailLineHtml(
      panelCopy.father,
      father == null ? panelCopy.unidentifiedFather : chipsHtml([father]),
    ),
    detailLineHtml(panelCopy.mother, mother == null ? missingMother : chipsHtml([mother])),
    parentage.length === 0 ? [] : [detailLineHtml('', parentage)],
  ].flat();
}

function partnerLines({ id, partner, spouses }: Person): ReadonlyArray<string> {
  const former = spouses.filter((spouse) => areFormerSpouses(id, spouse));
  const current = spouses.filter((spouse) => !former.includes(spouse));
  return [
    current.length === 0 ? [] : [detailLineHtml(panelCopy.spouse, chipsHtml(current))],
    former.length === 0 ? [] : [detailLineHtml(panelCopy.formerSpouse, chipsHtml(former))],
    isKnownPerson(partner)
      ? [
          detailLineHtml(
            byGender(partner, panelCopy.companion),
            `${chipsHtml([partner])} <span style="font-size:11.5px;color:var(--text-faint)">${panelCopy.partnershipNote}</span>`,
          ),
        ]
      : [],
  ].flat();
}

function placeHtml({ label, place }: PersonPlace): string {
  const address = `${MAP_ADDRESS}${encodeURIComponent(place)}`;
  return `<a class="place" href="${escapedHtml(address)}" target="_blank" rel="noopener noreferrer" data-label="${panelCopy.openInMap}" aria-label="${escapedHtml(panelCopy.placeWithMap(label, place))}"><span><span class="kind">${escapedHtml(label)}:</span> ${escapedHtml(place)}</span>${MAP_PIN}</a>`;
}

function placeLines(places: ReadonlyArray<PersonPlace>): ReadonlyArray<string> {
  return places.length === 0
    ? []
    : [
        detailLineHtml(
          panelCopy.places,
          `<div class="places">${places.map((place) => placeHtml(place)).join('')}</div>`,
        ),
      ];
}

function relativeLine(
  ids: ReadonlyArray<string>,
  masculine: readonly [string, string],
  feminine: readonly [string, string],
): ReadonlyArray<string> {
  if (ids.length === 0) {
    return [];
  }
  const word = countWithWord(ids, masculine, feminine).replace(COUNT_PATTERN, '');
  return [detailLineHtml(`${word.charAt(0).toUpperCase()}${word.slice(1)}`, chipsHtml(ids))];
}

function siblingIds(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => personOf(parent).children);
  const known = [...new Set(ofParents)].filter((child) => child !== id);
  return [known, siblingsWithoutParents(id)].flat();
}

function textLines(label: string, texts: ReadonlyArray<string>): ReadonlyArray<string> {
  return texts.map((text, index) => detailLineHtml(index === 0 ? label : '', escapedHtml(text)));
}
