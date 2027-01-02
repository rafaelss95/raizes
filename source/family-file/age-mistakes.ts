import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Discovery } from '#source/client/family/family-types';
import type { Citation } from '#source/family-file/citations';
import type { RecordedFamily } from '#source/family-file/recorded-family';
import type { StoredPerson } from '#source/family-file/stored-family';
import { DiscoveryTopic, Proof } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { dayText, momentIn, MomentLimit } from '#source/client/family/written-moment';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { citationsByPerson, isCertain } from '#source/family-file/citations';
import { paperDate } from '#source/family-file/recorded-facts';
import { yearsOfAge } from '#source/family-file/written-age';

const LEADING_DATE_PATTERN = /^\d{2}\/\d{2}\/\d{4}/u;
const certainProofs = new Set<Proof | undefined>([
  Proof.CERTIFICATE,
  Proof.DOCUMENT,
  Proof.ORIGINAL,
]);
const { age: texts } = recordedTexts.mistakes;

export function ageMistakes({ byId, stored }: RecordedFamily): ReadonlyArray<Discovery> {
  const mistakes = [...citationsByPerson(stored.documents)].flatMap(([personId, citations]) => {
    const person = byId.get(personId);
    return person?.isDeceased === true ? personMistakes(person, citations) : [];
  });
  return mistakes.toSorted((one, other) => one.label.localeCompare(other.label));
}

function ageMistake(citation: Citation, birth: string): ReadonlyArray<AgeMistake> {
  const { cited, document } = citation;
  const written = cited.age ?? '';
  const told = yearsOfAge(written);
  const date = paperDate(citation);
  if (told == null || !isCertain(citation) || !LEADING_DATE_PATTERN.test(date)) {
    return [];
  }
  const years = yearsFrom(birth, date);
  return told === years
    ? []
    : [{ documentId: document.id, written, year: date.slice(-'yyyy'.length), years }];
}

function exactBirth({ birth = '', birthProof }: StoredPerson): string | null {
  const moment = momentIn(birth);
  const isExact = moment?.limit === MomentLimit.EXACT;
  const day = isExact ? dayText(moment.start) : '';
  return certainProofs.has(birthProof) && LEADING_DATE_PATTERN.test(day) ? day : null;
}

function personMistakes(
  person: StoredPerson,
  citations: ReadonlyArray<Citation>,
): ReadonlyArray<Discovery> {
  const birth = exactBirth(person);
  if (birth == null) {
    return [];
  }
  const mistakes = citations.flatMap((citation) => ageMistake(citation, birth));
  const groups = groupedBy(mistakes, ({ written, year }) => `${written} ${year}`);
  return [...groups.values()].flatMap((group) => {
    const [first] = group;
    return first == null
      ? []
      : [
          {
            documentIds: group.map(({ documentId }) => documentId),
            id: `age-${first.documentId}-${person.id}`,
            label: texts.label(first.year),
            personIds: [person.id],
            text: texts.text({ ...first, birth, count: group.length }),
            title: person.name,
            topic: DiscoveryTopic.MISTAKE,
          },
        ];
  });
}

function yearsFrom(birth: string, date: string): number {
  const [birthDay = 0, birthMonth = 0, birthYear = 0] = birth
    .split('/')
    .map((part) => numberFrom(part));
  const [day = 0, month = 0, year = 0] = date.split('/').map((part) => numberFrom(part));
  const isBeforeBirthday = month < birthMonth || (month === birthMonth && day < birthDay);
  return year - birthYear - (isBeforeBirthday ? 1 : 0);
}

type AgeMistake = { documentId: string; written: string; year: string; years: number };
