import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { Hypothesis } from '#source/client/family/family-types';
import { coupleRecord, couplesOfFamily } from '#source/client/export/gedcom-couples';
import { gedcomDay } from '#source/client/export/gedcom-dates';
import {
  gedcomLines,
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';
import { personRecord } from '#source/client/export/gedcom-people';
import { SourceList } from '#source/client/export/gedcom-sources';
import { Quality } from '#source/client/export/source-quality';
import { family } from '#source/client/family/family-store';
import { plainHtml } from '#source/client/page/plain-html';
import { exportTexts, fileNoteText, hypothesisHeading } from '#source/client/texts/export-texts';

const ANCHOR_PATTERN = /<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gu;
const CODE_UNIT_BIT_COUNT = 8;
const SUBMITTER_ID = 'U1';
const SYSTEM_ID = 'RAIZES';

export function gedcomFile(fileName: string, today: Date): string {
  const { hypotheses, people } = family();
  const sources = new SourceList();
  const couples = couplesOfFamily();
  const personIds = new Map(people.map(({ id }, index) => [id, `I${String(index + 1)}`]));
  const theories = hypotheses.map((hypothesis, index) => ({
    hypothesis,
    record: gedcomText('NOTE', hypothesisText(hypothesis), { id: `N${String(index + 1)}` }),
  }));
  const personRecords = people.map((person) =>
    personRecord(
      person,
      {
        couples,
        hypothesisIds: theories.flatMap(({ hypothesis, record }) =>
          hypothesis.personIds?.includes(person.id) === true ? [record.id ?? ''] : [],
        ),
        personIds,
        recordId: personIds.get(person.id) ?? '',
      },
      sources,
    ),
  );
  const coupleRecords = couples.map((couple) => coupleRecord(couple, personIds, sources));
  return gedcomLines(
    [
      headNode(fileName, today),
      gedcomRecord('SUBM', SUBMITTER_ID, [gedcomNode('NAME', exportTexts.site)]),
      personRecords,
      coupleRecords,
      sources.records(),
      theories.map(({ record }) => record),
      gedcomNode('TRLR'),
    ].flat(),
  );
}

function headNode(fileName: string, today: Date): GedcomNode {
  return gedcomNode('HEAD', '', [
    gedcomNode('SOUR', SYSTEM_ID, [gedcomNode('NAME', exportTexts.site)]),
    gedcomNode('DATE', gedcomDay(today)),
    gedcomPointer('SUBM', SUBMITTER_ID),
    gedcomNode('FILE', fileName),
    gedcomNode('GEDC', '', [gedcomNode('VERS', '5.5.1'), gedcomNode('FORM', 'LINEAGE-LINKED')]),
    gedcomNode('CHAR', `UTF-${String(CODE_UNIT_BIT_COUNT)}`),
    gedcomNode('LANG', 'Portuguese'),
    gedcomText('NOTE', fileNoteText(Quality)),
  ]);
}

function hypothesisText({ badge, bodyHtml, title }: Hypothesis): string {
  return `${hypothesisHeading(badge, title)}\n${plainHtml(bodyHtml.replaceAll(ANCHOR_PATTERN, '$2: $1'))}`;
}
