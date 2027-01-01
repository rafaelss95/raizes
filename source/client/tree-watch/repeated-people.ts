import type { Person } from '#source/client/family/family-types';
import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import type { KnownFact, KnownLife } from '#source/client/tree-watch/known-life';
import { normalizedText } from '#source/client/family/names';
import { nameParticles } from '#source/client/texts/card-texts';
import { AlertKind, SideKind } from '#source/client/tree-watch/alert-types';
import { overlaps } from '#source/client/tree-watch/date-range';
import { foundAlert } from '#source/client/tree-watch/found-alert';
import { dateless, sideOf } from '#source/client/tree-watch/known-life';

const SURE_NAME_LENGTH = 3;
const DOUBLE_LETTER_PATTERN = /([a-z])\1/gu;
const oldSpellings = [
  ['ph', 'f'],
  ['th', 't'],
  ['y', 'i'],
  ['z', 's'],
] as const;

export function repeatedPeople(lives: ReadonlyArray<KnownLife>): ReadonlyArray<TreeAlert> {
  const named = lives.flatMap((life) => {
    const { isPlaceholder, name } = life.person;
    const [firstName = ''] = nameWords(name.split(' ', 1));
    return isPlaceholder === true ? [] : [{ firstName, life }];
  });
  const byFirstName = Map.groupBy(named, ({ firstName }) => firstName);
  return [...byFirstName.values()].flatMap((namesakes) => {
    const group = namesakes.length === 1 ? [] : namesakes.map(({ life }) => namedLife(life));
    return group.flatMap((one, index) =>
      group
        .slice(index + 1)
        .flatMap((other) =>
          isRepeated(one, other)
            ? [
                foundAlert(
                  AlertKind.REPEATED_PERSON,
                  [one.life.person.id, other.life.person.id],
                  [personFact(one.life), personFact(other.life)],
                ),
              ]
            : [],
        ),
    );
  });
}

function canBeSame(one: KnownLife, other: KnownLife): boolean {
  const pairs = [
    [one.bornIn, other.bornIn],
    [one.death, other.death],
  ] as const;
  const isApart = pairs.some(
    ([first, second]) => first != null && second != null && !overlaps(first.range, second.range),
  );
  return !isApart && !isAfter(one, other) && !isAfter(other, one);
}

function isAfter({ bornIn }: KnownLife, { death }: KnownLife): boolean {
  return bornIn != null && death != null && bornIn.range.earliest > death.range.latest;
}

function isRepeated(one: NamedLife, other: NamedLife): boolean {
  const { id } = one.life.person;
  const { id: otherId } = other.life.person;
  if (one.relatives.has(otherId) || other.relatives.has(id) || !canBeSame(one.life, other.life)) {
    return false;
  }
  const isNear = [...one.relatives].some((relative) => other.relatives.has(relative));
  const [short, long] =
    one.words.length <= other.words.length ? [one.words, other.words] : [other.words, one.words];
  const isWithin = short.every((word) => long.includes(word));
  const isEqual = isWithin && short.length === long.length;
  return (isNear && isWithin) || (isEqual && short.length >= SURE_NAME_LENGTH);
}

function namedLife(life: KnownLife): NamedLife {
  const { person } = life;
  return { life, relatives: relativesOf(person), words: nameWords(person.name.split(' ')) };
}

function nameWords(names: ReadonlyArray<string>): ReadonlyArray<string> {
  return names.flatMap((name) => {
    let word = normalizedText(name);
    if (word.length === 0 || nameParticles.has(word)) {
      return [];
    }
    for (const [old, current] of oldSpellings) {
      word = word.replaceAll(old, current);
    }
    return [word.replaceAll(DOUBLE_LETTER_PATTERN, '$1')];
  });
}

function personFact({ birth, death, person }: KnownLife): KnownFact {
  const dates = [birth, death].flatMap((fact) => fact?.side.text ?? []).join('; ');
  return { range: dateless, side: sideOf(SideKind.PERSON, person.id, dates) };
}

function relativesOf({ children, father, mother, relationships }: Person): ReadonlySet<string> {
  const partners = relationships.map(({ partnerId }) => partnerId);
  return new Set([father, mother, children, partners].flat().flatMap((id) => id ?? []));
}

type NamedLife = { life: KnownLife; relatives: ReadonlySet<string>; words: ReadonlyArray<string> };
