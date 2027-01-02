import type { ReactNode } from 'react';
import type { ReportActions } from '#source/client/features/family-reports/report-actions';
import type {
  SheetChild,
  SheetContents,
  SheetDocument,
  SheetPerson,
} from '#source/client/scenes/family-reports/sheet-contents';
import {
  FactsLook,
  NoteTone,
  PeopleOrder,
  Report,
  ReportLook,
} from '#source/client/design-system/report';
import { Section, SectionLook } from '#source/client/design-system/section';
import { DescentState } from '#source/client/family/descendants';
import { sheetRows } from '#source/client/scenes/family-reports/sheet-contents';
import { familySheetTexts, weakParentsText } from '#source/client/texts/family-reports-texts';

export function FamilySheetBody({ actions, contents }: FamilySheetBodyProps): ReactNode {
  const { children, documents, people, union } = contents;
  return (
    <Report.Root look={ReportLook.EVEN}>
      <Report.Couple>
        {people.map((person) => (
          <PersonColumn actions={actions} key={person.id} person={person} />
        ))}
      </Report.Couple>
      {union != null && <Report.Facts facts={[union]} look={FactsLook.UNION} />}
      <Section look={SectionLook.REPORT} title={familySheetTexts.children}>
        {children.length === 0 ? (
          <Report.Notice text={familySheetTexts.childless} />
        ) : (
          <Report.People>
            {children.map((child, index) => (
              <ChildEntry actions={actions} child={child} key={child.id} place={index + 1} />
            ))}
          </Report.People>
        )}
      </Section>
      <Section look={SectionLook.REPORT} title={familySheetTexts.documents}>
        {documents.length === 0 ? (
          <Report.Notice text={familySheetTexts.undocumented} />
        ) : (
          <Report.People order={PeopleOrder.LISTED}>
            {documents.map((document) => (
              <DocumentEntry actions={actions} document={document} key={document.id} />
            ))}
          </Report.People>
        )}
      </Section>
    </Report.Root>
  );
}

function ChildEntry({ actions, child, place }: ChildEntryProps): ReactNode {
  const { couple, id, name, unions, weakLevel, weakReason, years } = child;
  return (
    <Report.Entry
      name={name}
      number={String(place)}
      onOpen={() => actions.onOpenPerson(id)}
      state={weakLevel == null ? null : DescentState.PROBABLE}
      years={years}
    >
      {unions.map((text) => (
        <Report.Note key={text} text={text} />
      ))}
      {weakLevel != null && (
        <Report.Note text={weakParentsText(weakLevel, weakReason)} tone={NoteTone.WARNING} />
      )}
      {couple != null && (
        <Report.Link
          onOpen={() => actions.onOpenSheet(couple.value)}
          text={familySheetTexts.viewSheet}
        />
      )}
    </Report.Entry>
  );
}

function DocumentEntry({ actions, document }: DocumentEntryProps): ReactNode {
  const { id, isLocked, sourceLines, title } = document;
  return isLocked ? (
    <Report.LockedEntry text={title} />
  ) : (
    <Report.Entry name={title} onOpen={() => actions.onOpenDocument(id)}>
      {sourceLines.map((line) => (
        <Report.Note key={line} text={line} />
      ))}
    </Report.Entry>
  );
}

function PersonColumn({ actions, person }: PersonColumnProps): ReactNode {
  const { facts, id, name, parents } = person;
  const known = sheetRows.flatMap(({ label, row }) => {
    const text = facts[row];
    return text.length === 0 ? [] : [{ label, text }];
  });
  return (
    <Report.Person name={name} onOpen={() => actions.onOpenPerson(id)}>
      <Report.Facts facts={known} look={FactsLook.PERSON} />
      {parents != null && (
        <Report.Link
          onOpen={() => actions.onOpenSheet(parents.value)}
          text={familySheetTexts.parentsSheet}
        />
      )}
    </Report.Person>
  );
}

type ChildEntryProps = { actions: ReportActions; child: SheetChild; place: number };

type DocumentEntryProps = { actions: ReportActions; document: SheetDocument };

type FamilySheetBodyProps = { actions: ReportActions; contents: SheetContents };

type PersonColumnProps = { actions: ReportActions; person: SheetPerson };
