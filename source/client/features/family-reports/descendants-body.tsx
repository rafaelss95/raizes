import type { ReactNode } from 'react';
import type { Descendant, DescendantFamily } from '#source/client/family/descendants';
import type { ReportActions } from '#source/client/features/family-reports/report-actions';
import type { DescendantsReport } from '#source/client/scenes/family-reports/report-types';
import { NoteTone, Report, ReportLook } from '#source/client/design-system/report';
import { Section, SectionLook } from '#source/client/design-system/section';
import { DescentState, ROOT_NUMBER } from '#source/client/family/descendants';
import { personOf } from '#source/client/family/family-store';
import { kinshipToRoot } from '#source/client/family/kinship-to-root';
import { isInDirectLine, personLine } from '#source/client/scenes/family-reports/report-people';
import {
  childrenOfText,
  familySheetTexts,
  generationTitle,
} from '#source/client/texts/family-reports-texts';

const shownStates = {
  [DescentState.AFTER_PROBABLE]: DescentState.AFTER_PROBABLE,
  [DescentState.FIRM]: null,
  [DescentState.PROBABLE]: DescentState.PROBABLE,
} satisfies Record<DescentState, DescentState | null>;

export function DescendantsBody({ actions, report }: DescendantsBodyProps): ReactNode {
  const { generations, ids, summary } = report;
  return (
    <Report.Root look={ReportLook.SPACED}>
      <Report.Summary text={summary} />
      <Report.People>
        {ids.map((id) => (
          <DescendantEntry
            actions={actions}
            descendant={{ firstNumber: null, id, number: ROOT_NUMBER, state: DescentState.FIRM }}
            key={id}
          />
        ))}
      </Report.People>
      {generations.map(({ families }, index) => {
        const title = generationTitle(index + 1);
        return (
          <Section key={title} look={SectionLook.REPORT} title={title}>
            {families.map((family) => (
              <FamilyEntry
                actions={actions}
                family={family}
                key={`${family.number} ${family.couple.value}`}
              />
            ))}
          </Section>
        );
      })}
    </Report.Root>
  );
}

function DescendantEntry({ actions, descendant }: DescendantEntryProps): ReactNode {
  const { id, number, state } = descendant;
  const { details, name, warning, years } = personLine(descendant);
  const isDirectLine = isInDirectLine(id);
  const kinship = isDirectLine ? kinshipToRoot(id) : '';
  return (
    <Report.Entry
      isDirectLine={isDirectLine}
      name={name}
      number={number}
      onOpen={() => actions.onOpenPerson(id)}
      state={shownStates[state]}
      years={years}
    >
      {details.map((text) => (
        <Report.Note key={text} text={text} />
      ))}
      {warning != null && <Report.Note text={warning} tone={NoteTone.WARNING} />}
      {kinship.length > 0 && <Report.Pill text={kinship} />}
    </Report.Entry>
  );
}

function FamilyEntry({ actions, family }: FamilyEntryProps): ReactNode {
  const { children, couple, number, otherId, parentId } = family;
  const names = [parentId, otherId ?? []].flat().map((id) => personOf(id).name);
  return (
    <Report.Family
      link={
        <Report.Link
          onOpen={() => actions.onOpenSheet(couple.value)}
          text={familySheetTexts.viewSheet}
        />
      }
      title={childrenOfText(number, names)}
    >
      <Report.People>
        {children.map((child) => (
          <DescendantEntry actions={actions} descendant={child} key={child.number} />
        ))}
      </Report.People>
    </Report.Family>
  );
}

type DescendantEntryProps = { actions: ReportActions; descendant: Descendant };

type DescendantsBodyProps = { actions: ReportActions; report: DescendantsReport };

type FamilyEntryProps = { actions: ReportActions; family: DescendantFamily };
