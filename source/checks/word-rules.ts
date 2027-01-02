import type { StoredFamily } from '#source/family-file/stored-family';
import { personNotes } from '#source/checks/person-notes';
import { plainHtml } from '#source/client/page/plain-html';
import { wordRuleTexts } from '#source/client/texts/word-rule-texts';
import { storedFamilyOrNull } from '#source/family-file/stored-family';

const EM_DASH_PATTERN = /\u2014/u;
const QUOTE_PATTERN = /"[^"]*"/gu;
const { deathPattern, oldWordPattern, tellerPattern } = wordRuleTexts;
const rules = [
  ['says that someone died with the word the family does not use', deathPattern],
  ['has a word of old papers; write it in the words of today', oldWordPattern],
  ['has an em dash', EM_DASH_PATTERN],
] as const;

export function wordProblems(text: string): ReadonlyArray<string> {
  const stored = storedFamilyOrNull(text);
  return stored == null
    ? []
    : [oldWords(stored), plainTellers(stored), unnamedPeople(stored)].flat();
}

function brokenRules(texts: ReadonlyArray<string>): ReadonlyArray<string> {
  const ownWords = texts.map((text) => text.replaceAll(QUOTE_PATTERN, ''));
  return rules.flatMap(([problem, pattern]) =>
    ownWords.some((text) => pattern.test(text)) ? [problem] : [],
  );
}

function oldWords(stored: StoredFamily): ReadonlyArray<string> {
  return Object.entries(writtenTexts(stored)).flatMap(([subject, all]) =>
    all.flatMap((texts, index) =>
      brokenRules(texts).map(
        (problem) => `The ${subject} ${String(index + 1)} of the family data ${problem}`,
      ),
    ),
  );
}

function plainTellers({ people }: StoredFamily): ReadonlyArray<string> {
  const names = people.flatMap(({ name }) => (name.includes(' ') ? [name] : []));
  return people.flatMap(
    ({ baptism = '', birth = '', death = '', details = [], marriage = '', notes }, index) => {
      const told = [[baptism, birth, death, marriage], details.map(({ text }) => text), notes]
        .flat()
        .filter((text) => tellerPattern.test(text));
      return told.some((text) => names.some((name) => text.includes(`por ${name}`)))
        ? [
            `Person ${String(index + 1)} of the family data writes who told a fact; use {person:<id>}`,
          ]
        : [];
    },
  );
}

function unnamedPeople({ discoveries = [], people }: StoredFamily): ReadonlyArray<string> {
  const names = new Map(people.map(({ id, name }) => [id, name]));
  return discoveries.flatMap(({ account = '', label, personIds, text, title }, index) => {
    const told = [account, label, text, title].join(' ');
    return personIds.every((id) =>
      [`{person:${id}}`, names.get(id) ?? id].some((name) => told.includes(name)),
    )
      ? []
      : [
          `Discovery ${String(index + 1)} of the family data does not say the full name of everyone`,
        ];
  });
}

function writtenTexts({
  discoveries = [],
  documents,
  hypotheses,
  people,
  updates = [],
}: StoredFamily): Readonly<Record<string, ReadonlyArray<ReadonlyArray<string>>>> {
  return {
    discovery: discoveries.map(({ account = '', text, title, warning = '' }) => [
      account,
      text,
      title,
      warning,
    ]),
    document: documents.map(({ modernText }) => [modernText]),
    hypothesis: hypotheses.map(({ bodyHtml, title }) => [plainHtml(bodyHtml), title]),
    person: people.map((person) => personNotes(person)),
    update: updates.map(({ detail = '', title }) => [detail, title]),
  };
}
