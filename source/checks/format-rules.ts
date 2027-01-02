import type { Family, Person } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { momentIn } from '#source/client/family/written-moment';
import { formatRuleTexts } from '#source/client/texts/format-rule-texts';

const FIRST_YEAR_PATTERN = /\d{4}/u;
const NOTE_START = '(';
const SENTENCE_END = '.';
const facts = [LifeFact.BIRTH, LifeFact.BAPTISM, LifeFact.MARRIAGE, LifeFact.DEATH] as const;
const { abbreviationPattern, clockPattern, factPattern, orDatePattern, placeAlonePattern } =
  formatRuleTexts;

export function formatProblems({ documents, people }: Family): ReadonlyArray<string> {
  const ofPeople = people.flatMap((person, index) =>
    [facts.flatMap((fact) => factProblems(person, fact)), detailProblems(person)]
      .flat()
      .map((problem) => `Person ${String(index + 1)} of the family data ${problem}`),
  );
  const ofDocuments = documents.flatMap(({ location }, index) =>
    hasStrangeWords(location)
      ? [`Document ${String(index + 1)} of the family data shortens a word of its location`]
      : [],
  );
  return [ofPeople, ofDocuments].flat();
}

function detailProblems({ details = [] }: Person): ReadonlyArray<string> {
  return details.flatMap(({ fact, text }) =>
    [
      fact == null && !text.endsWith(SENTENCE_END) ? ['has a detail without a final period'] : [],
      hasStrangeWords(text) ? ['has a detail with a shortened word or hour'] : [],
    ].flat(),
  );
}

function factProblems(person: Person, fact: (typeof facts)[number]): ReadonlyArray<string> {
  const text = person[fact] ?? '';
  const [written = ''] = text.split(NOTE_START);
  const isUnread = FIRST_YEAR_PATTERN.test(written) && momentIn(text) == null;
  return text.length === 0
    ? []
    : [
        isInFormat(written.trim(), fact) ? [] : [`writes the ${fact} out of the format`],
        isUnread ? [`has a ${fact} that no reader of dates understands`] : [],
        hasStrangeWords(text) ? [`has a ${fact} with a shortened word or hour`] : [],
      ].flat();
}

function hasStrangeWords(text: string): boolean {
  return abbreviationPattern.test(text) || clockPattern.test(text);
}

function isInFormat(written: string, fact: LifeFact): boolean {
  const isPlaceAlone = fact !== LifeFact.BIRTH && placeAlonePattern.test(written);
  return isPlaceAlone || (factPattern.test(written) && !orDatePattern.test(written));
}
