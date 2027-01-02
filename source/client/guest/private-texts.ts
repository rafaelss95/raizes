import type { Family, Person } from '#source/client/family/family-types';

export const EARLIEST_PRIVATE_GENERATION = 3;
const ACCENT_PATTERN = /\p{Diacritic}/gu;
const NAMED_PATTERN = /(?<![.!?:]\s)(?<=\s|\()\p{Uppercase_Letter}[\p{Letter}'-]+/gu;
const PERSONAL_PATTERN =
  /@|\b(?:bisnet|celular|cep|cpf|genr|identidade|net[ao]s?\b|nora|rg\b|sobrinh|telefone|titulo de eleitor|whatsapp)|\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/u;
const PLACE_NAME_PATTERN = /^[^,]+/u;
const UNJOINED_PATTERN = /^\S+ \S+$/u;
const WORD_PATTERN = /[\p{Letter}'-]+/gu;
const particles = new Set(['a', 'confirmar', 'da', 'das', 'de', 'do', 'dos', 'e', 'filho', 'nome']);

function isLiving({ isDeceased }: Person): boolean {
  return isDeceased !== true;
}

export function livingPeople(people: ReadonlyArray<Person>): ReadonlyArray<Person> {
  return people.filter((person) => isLiving(person));
}

export function privateTextCheck({ people, reviewerName, surnames }: Family): TextCheck {
  const common = new Set(surnames.flatMap((surname) => wordsOf(surname)));
  for (const person of people) {
    if (isLiving(person)) {
      continue;
    }
    for (const word of namesOf(person).flatMap((name) => wordsOf(name))) {
      common.add(word);
    }
  }
  const living = livingPeople(people).flatMap((person) => namesOf(person));
  const words = new Set([...living, reviewerName].flatMap((name) => ownWords(name, common)));
  const beginnings = new Set(living.flatMap((name) => fullBeginning(name)));
  const places = new Set(placeNamesOf(people).filter((name) => !beginnings.has(name)));
  return (text) => {
    const written = wordsOf(text);
    const isInPlace = (word: string, index: number): boolean =>
      places.has(`${word} ${written[index + 1] ?? ''}`) ||
      places.has(`${written[index - 1] ?? ''} ${word}`);
    return (
      PERSONAL_PATTERN.test(plainText(text)) ||
      written.some((word, index) => words.has(word) && !isInPlace(word, index)) ||
      written.some((word, index) => beginnings.has(`${word} ${written[index + 1] ?? ''}`))
    );
  };
}

export function strangerCheck({ people, places, surnames }: Family): TextCheck {
  const known = new Set(
    [
      surnames,
      people.flatMap((person) => (isLiving(person) ? [] : namesOf(person))),
      Object.values(places).map(({ name }) => name),
    ]
      .flat()
      .flatMap((text) => wordsOf(text)),
  );
  return (text) =>
    (text.match(NAMED_PATTERN) ?? [])
      .flatMap((name) => wordsOf(name))
      .some((word) => !known.has(word));
}

function fullBeginning(name: string): ReadonlyArray<string> {
  const [first, second] = wordsOf(name);
  return first == null || second == null ? [] : [`${first} ${second}`];
}

function namesOf({ name, searchNames = [] }: Person): ReadonlyArray<string> {
  return [name, ...searchNames];
}

function ownWords(name: string, common: ReadonlySet<string>): ReadonlyArray<string> {
  return wordsOf(name).filter((word) => !common.has(word));
}

function plainText(text: string): string {
  return text.normalize('NFD').replaceAll(ACCENT_PATTERN, '').toLowerCase();
}

function placeNamesOf(people: ReadonlyArray<Person>): ReadonlyArray<string> {
  return people.flatMap((person) =>
    isLiving(person)
      ? []
      : (person.places ?? []).flatMap(({ place }) => {
          const [name = ''] = PLACE_NAME_PATTERN.exec(place) ?? [];
          return UNJOINED_PATTERN.test(name) ? [wordsOf(name).join(' ')] : [];
        }),
  );
}

function wordsOf(text: string): ReadonlyArray<string> {
  return (plainText(text).match(WORD_PATTERN) ?? []).filter((word) => !particles.has(word));
}

export type TextCheck = (text: string) => boolean;
