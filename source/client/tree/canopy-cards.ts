import type { Person } from '#source/client/family/family-types';
import type { Bud, PlacedPerson, Vacancy } from '#source/client/tree/canopy-types';
import type { LayoutPosition } from '#source/client/tree/layout-types';
import { viewState } from '#source/client/app/view-state';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { weakLinkWords } from '#source/client/family/link-words';
import { firstName, hasOnlyFirstName, initials, splitName } from '#source/client/family/names';
import { isUnproven, pathLevel } from '#source/client/family/path-level';
import { twinWord } from '#source/client/family/twins';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { inRem } from '#source/client/page/text-scale';
import { widthInLetters } from '#source/client/page/text-width';
import { photoHtml } from '#source/client/photos/person-photos';
import { cardCopy } from '#source/client/texts/card-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle } from '#source/client/texts/kinship-words';
import { treeCopy } from '#source/client/texts/tree-texts';
import { twinTexts } from '#source/client/texts/twin-texts';
import { isBudInBloom } from '#source/client/tree/canopy-buds';
import { isRootRole } from '#source/client/tree/canopy-items';
import { isLinesView, isMiniLevel } from '#source/client/tree/canopy-measures';
import { CanopySide, PersonRole } from '#source/client/tree/canopy-types';
import { cardDotHtml } from '#source/client/tree/card-dot';
import { cardFlagHtml, spokenOrigin } from '#source/client/tree/card-flag';
import { cardKinMarksHtml, spokenKinMarks } from '#source/client/tree/card-kin-marks';
import { bloomHtml, flowerHtml, inlineFlowerHtml } from '#source/client/tree/flower';
import { laterContents } from '#source/client/tree/later-contents';
import { areaAttribute } from '#source/client/tree/world-area';

const LONGEST_KINSHIP_LENGTH = 12;
const MINI_FLAG = ' mini';
const NEUTRAL_COLOR = '#57606a';
const START_FLAG = ' start-person';
const UNPROVEN_FLAG = ' unproven';

export function budHtml(bud: Bud, positions: ReadonlyMap<string, LayoutPosition>): string {
  const { isMini, isOpen, key, label, ownerId, x, y } = bud;
  const name = escapedHtml(firstName(ownerId));
  const flower = isBudInBloom(bud, positions) ? inlineFlowerHtml({ moment: 400, size: 15 }) : '';
  return `<button class="bud${isOpen ? ' open-state' : ''}${isMini ? MINI_FLAG : ''}" type="button" data-bud="${key}" ${areaAttribute([bud])} aria-expanded="${isOpen}" aria-label="${treeCopy.budLabel(isOpen, label, name)}" style="left:${inRem(x)};top:${inRem(y)}"><span aria-hidden="true" class="bud-sign">${isOpen ? '−' : '+'}</span>${isMini ? '' : label}${flower}</button>`;
}

export function cardHtml(placed: PlacedPerson): string {
  const person = personOf(placed.id);
  const { rootId } = viewState;
  const relation = kinshipOf(rootId, placed.id);
  const kinship = relation.word === kinshipCopy.root ? treeCopy.shortRoot : kinshipTitle(relation);
  const name = escapedHtml(person.name);
  const spoken = [
    person.name,
    kinship,
    spokenKinMarks(person),
    twinWord(person.id) ?? [],
    spokenOrigin(person) ?? [],
    weakLinkWords(person.id) ?? [],
  ]
    .flat()
    .join(', ');
  const attributes = `role="button" tabindex="0" data-id="${person.id}" data-side="${markupSide(placed.role)}" data-family-side="${placed.side}"${levelAttribute(person)} aria-label="${escapedHtml(spoken)}" title="${name}" ${columnArea(placed)} style="left:${inRem(placed.x - placed.width / 2)};top:${inRem(placed.y)}"`;
  return isLinesView()
    ? pointHtml(person, placed, attributes)
    : plaqueHtml(person, placed, attributes, kinship);
}

export function vacancyHtml(vacancy: Vacancy): string {
  const { childId, height, isFather, level, width, x, y } = vacancy;
  const parent = isFather ? treeCopy.father : treeCopy.mother;
  const label = treeCopy.vacancyLabel(parent, escapedHtml(personOf(childId).name));
  return `<button class="vacancy${isMiniLevel(level) ? MINI_FLAG : ''}" type="button" data-suggest="${childId}" ${columnArea(vacancy)} aria-label="${label}" style="left:${inRem(x - width / 2)};top:${inRem(y)};width:${inRem(width)};height:${inRem(height)}"><span class="vacancy-mark">?</span></button>`;
}

function columnArea({ height, x, y }: PlacedPerson | Vacancy): string {
  return areaAttribute([
    { x, y },
    { x, y: y + height },
  ]);
}

function flowersHtml(id: string, isMini: boolean): string | null {
  if (!isBirthdayToday(id)) {
    return null;
  }
  const first = flowerHtml({ moment: 300, size: isMini ? 13 : 20, x: '84%', y: '14%' });
  const others = [
    flowerHtml({ moment: 420, size: 13, x: '100%', y: '38%' }),
    flowerHtml({ moment: 520, size: 12, x: '60%', y: '-3%' }),
  ];
  return isMini ? first : [first, others].flat().join('');
}

function fullNameHtml(person: Person): string {
  const { givenName } = splitName(person);
  const words = givenName.split(' ');
  const lineWidths = [...words.keys()].map((index) => {
    const rest = words.slice(index + 1);
    return Math.max(
      widthInLetters(words.slice(0, index + 1).join(' ')),
      rest.length > 0 ? widthInLetters(rest.join(' ')) : 0,
    );
  });
  const twoLineWidth = Math.min(...lineWidths).toFixed(2);
  const textWidth = Math.max(...words.map((word) => widthInLetters(word))).toFixed(2);
  return `<div class="given-name" style="--two-line-width:${twoLineWidth};--text-width:${textWidth}">${escapedHtml(givenName)}</div>${surnameHtml(person)}`;
}

function fullYearsHtml(person: Person): string {
  const lines = [withCrossIcon(cardYears(person)), twinWord(person.id) ?? []].flat();
  return lines.map((line) => `<div class="years">${line}</div>`).join('');
}

function levelAttribute({ id }: Person): string {
  const level = pathLevel(id);
  return level == null ? '' : ` data-level="${level}"`;
}

function markupSide(role: PersonRole): PersonRole {
  const isGrandchild = role === PersonRole.GRANDCHILD;
  return isGrandchild ? PersonRole.COLLATERAL : role;
}

function plaqueHtml(
  person: Person,
  { role }: PlacedPerson,
  attributes: string,
  kinship: string,
): string {
  const isLong = kinship.length > LONGEST_KINSHIP_LENGTH;
  const twin = twinWord(person.id);
  const shortKinship = isLong ? treeCopy.shortPartner(kinship) : kinship;
  const kinshipText = twin == null ? shortKinship : twinTexts.onCard(shortKinship, twin);
  const flags = `${isRootRole(role) ? START_FLAG : ''}${person.isPlaceholder === true ? ' placeholder' : ''}${unprovenFlag(person)}`;
  const years = cardYears(person);
  const contentsHtml = (): string =>
    `${cardKinMarksHtml(person)}${cardFlagHtml(person) ?? ''}<div class="avatar" data-part="avatar">${escapedHtml(initials(person.name))}${photoHtml(person.id)}</div><div class="kinship" style="--text-width:${widthInLetters(kinshipText).toFixed(2)}">${escapedHtml(kinshipText)}</div>${fullNameHtml(person)}<div class="years" style="--text-width:${widthInLetters(years).toFixed(2)}">${cardDotHtml(person)}<span>${withCrossIcon(years)}</span></div>${bloomHtml(person.id)}`;
  return `<div class="card plaque${flags}" data-part="card" ${attributes} ${laterContents(`card:${person.id}`, contentsHtml)}></div>`;
}

function pointHtml(
  person: Person,
  { level, role, side }: PlacedPerson,
  attributes: string,
): string {
  const { givenName, surname } = splitName(person);
  const isMini = isMiniLevel(level);
  const isRoot = isRootRole(role);
  const [firstWord = ''] = givenName.split(' ');
  const flags = `${isMini ? MINI_FLAG : ''}${isRoot ? START_FLAG : ''}${unprovenFlag(person)}`;
  const surnameLine = isMini
    ? writtenSurnameHtml(surname.split(' ').at(-1) ?? '')
    : surnameHtml(person);
  const contentsHtml = (): string =>
    `${cardKinMarksHtml(person)}${cardFlagHtml(person) ?? ''}<div class="avatar" data-part="avatar" style="--color:${isRoot ? 'var(--text)' : sideColor(side)}">${escapedHtml(initials(person.name))}${photoHtml(person.id)}${flowersHtml(person.id, isMini) ?? ''}</div><div class="given-name">${escapedHtml(firstWord)}</div>${surnameLine}${isMini ? `<div class="years">${withCrossIcon(shortCardYears(person))}</div>` : fullYearsHtml(person)}`;
  return `<div class="card point${flags}" data-part="card" ${attributes} ${laterContents(`card:${person.id}`, contentsHtml)}></div>`;
}

function sideColor(side: CanopySide): string {
  switch (side) {
    case CanopySide.FATHER:
      return 'var(--father-side)';
    case CanopySide.MOTHER:
      return 'var(--mother-side)';
    case CanopySide.ROOT:
      return NEUTRAL_COLOR;
  }
}

function surnameHtml(person: Person): string {
  return hasOnlyFirstName(person)
    ? `<div class="missing-surname" data-part="missing-surname">${cardCopy.missingSurname}</div>`
    : writtenSurnameHtml(splitName(person).surname);
}

function unprovenFlag({ id }: Person): string {
  return isUnproven(id) ? UNPROVEN_FLAG : '';
}

function writtenSurnameHtml(surname: string): string {
  const width = Math.max(1, widthInLetters(surname)).toFixed(2);
  return `<div class="surname" style="--text-width:${width}">${escapedHtml(surname)}</div>`;
}
