import type { Person, PersonPlace } from '#source/client/family/family-types';
import { findPerson } from '#source/client/family/family-store';
import { LifeFact, Proof, RelationshipKind, Sex } from '#source/client/family/family-types';
import { LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { normalizedText } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { GapKind } from '#source/client/questions/gap-kind';
import { gapsOf } from '#source/client/questions/gaps';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { capitalized, listedText } from '#source/client/texts/joined-text';
import { GapStatus, toConfirmTexts } from '#source/client/texts/to-confirm-texts';

const dateFacts = [LifeFact.BIRTH, LifeFact.MARRIAGE, LifeFact.DEATH] as const;
const gapGroups = [GapStatus.MISSING, GapStatus.UNPROVEN, GapStatus.LIKELY] as const;
const factByGap: ReadonlyMap<GapKind, DateFact> = new Map([
  [GapKind.BIRTH, LifeFact.BIRTH],
  [GapKind.DEATH, LifeFact.DEATH],
  [GapKind.MARRIAGE, LifeFact.MARRIAGE],
] as const);

export function toConfirmLines(person: Person): ReadonlyArray<string> {
  const items = toConfirmOf(person);
  const groups = gapGroups.map((kind) => groupHtml(kind, items)).join('');
  return items.length === 0 ? [] : [detailLineHtml(toConfirmTexts.heading, groups)];
}

function dateGaps(person: Person): ReadonlyArray<DateGap> {
  return gapsOf(person).flatMap(({ isUnproven, kind }) => {
    const fact = factByGap.get(kind);
    return fact == null || !isExpected(person, fact, isUnproven) ? [] : [{ fact, isUnproven }];
  });
}

function isExpected(person: Person, fact: DateFact, isUnproven: boolean): boolean {
  switch (fact) {
    case LifeFact.BIRTH:
      return isUnproven || (readFactDate(person.baptism)?.day ?? 0) === 0;
    case LifeFact.DEATH:
      return person.isDeceased === true;
    case LifeFact.MARRIAGE:
      return person.relationships.some(
        ({ kind, partnerId }) => partnerId != null && kind !== RelationshipKind.COMPANION,
      );
  }
}

function groupHtml(kind: GapStatus, items: ReadonlyArray<ItemToConfirm>): string {
  const rows = items.flatMap((item) => (item.kind === kind ? [itemHtml(item)] : []));
  const title = `<p class="to-confirm-title">${toConfirmTexts.groups[kind]}</p>`;
  return rows.length === 0 ? '' : `${title}<ul class="to-confirm">${rows.join('')}</ul>`;
}

function hasMarriedName(person: Person): boolean {
  const { name, notes, sex } = person;
  const isToldByFamily = sex === Sex.FEMALE && parentageLevel(person.id) === LinkLevel.FAMILY;
  const isTold = notes.some((note) => toConfirmTexts.tellsMaidenName(note));
  return isToldByFamily && !isTold && isUnlikeParents(person, lastName(name));
}

function hasShortName({ isPlaceholder, name }: Person): boolean {
  return isPlaceholder === true || !name.includes(' ');
}

function isLikelyFact(person: Person, fact: DateFact): boolean {
  return person[`${fact}Proof`] === Proof.PROBABLE;
}

function isUnlikeParents({ father, mother }: Person, surname: string): boolean {
  const parents = [findPerson(father), findPerson(mother)].filter((parent) => parent != null);
  return (
    parents.length > 1 &&
    parents.every((parent) => !normalizedText(parent.name).split(' ').includes(surname))
  );
}

function itemHtml({ name, reason }: ItemToConfirm): string {
  const note =
    reason == null ? '' : `<span class="to-confirm-reason">${escapedHtml(reason)}</span>`;
  return `<li class="to-confirm-item"><span>${escapedHtml(name)}</span>${note}</li>`;
}

function itemOf(kind: GapStatus, name: string, reason: string | null = null): ItemToConfirm {
  return { kind, name: capitalized(name), reason };
}

function lastName(name: string): string {
  return normalizedText(name).split(' ').at(-1) ?? '';
}

function likelyPlaceName(person: Person, { fact, label, place }: PersonPlace): string {
  if (fact == null) {
    return `${label.toLowerCase()} ${place}`;
  }
  const name = toConfirmTexts.fact[fact];
  const isLikely = dateFacts.some((other) => other === fact && isLikelyFact(person, other));
  return isLikely ? name : toConfirmTexts.placeOf(name);
}

function likelyItems(person: Person): ReadonlyArray<ItemToConfirm> {
  const places = (person.places ?? []).filter(({ isProbable }) => isProbable === true);
  const namesByReason = new Map<string | null, string[]>();
  for (const place of places) {
    const { reason = null } = place;
    const names = namesByReason.get(reason) ?? [];
    names.push(likelyPlaceName(person, place));
    namesByReason.set(reason, names);
  }
  const alone = dateFacts.filter(
    (fact) => isLikelyFact(person, fact) && !places.some((place) => place.fact === fact),
  );
  return [
    [...namesByReason].map(([reason, names]) =>
      itemOf(GapStatus.LIKELY, listedText(names), reason),
    ),
    alone.map((fact) => itemOf(GapStatus.LIKELY, toConfirmTexts.fact[fact])),
  ].flat();
}

function missingDateName(person: Person, fact: DateFact): string {
  const text = person[fact] ?? '';
  const cards = {
    [LifeFact.BIRTH]: person.shortBirth,
    [LifeFact.DEATH]: person.shortDeath,
    [LifeFact.MARRIAGE]: person.marriage,
  } satisfies Record<DateFact, string | undefined>;
  if (fact === LifeFact.BIRTH && toConfirmTexts.isBirthday(text)) {
    return toConfirmTexts.yearOfBirth;
  }
  const { date, exactDate } = toConfirmTexts;
  return readFactDate(text, cards[fact]) == null ? date[fact] : exactDate[fact];
}

export function toConfirmOf(person: Person): ReadonlyArray<ItemToConfirm> {
  const gaps = dateGaps(person).filter(({ fact }) => !isLikelyFact(person, fact));
  const missing = [
    hasShortName(person) ? toConfirmTexts.fullName : [],
    hasMarriedName(person) ? toConfirmTexts.maidenName : [],
    gaps.flatMap(({ fact, isUnproven }) => (isUnproven ? [] : [missingDateName(person, fact)])),
  ].flat();
  const unprovenTexts = gaps.flatMap(({ fact, isUnproven }) =>
    isUnproven ? [toConfirmTexts.fact[fact]] : [],
  );
  return [
    missing.map((name) => itemOf(GapStatus.MISSING, name)),
    unprovenTexts.map((name) => itemOf(GapStatus.UNPROVEN, name)),
    likelyItems(person),
  ].flat();
}

type DateFact = (typeof dateFacts)[number];

type DateGap = { fact: DateFact; isUnproven: boolean };

type ItemToConfirm = { kind: GapStatus; name: string; reason: string | null };
