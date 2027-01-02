import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { Family } from '#source/client/family/family-types';
import type { FileSource } from '#source/client/features/common/use-written-file';
import type { ReportActions } from '#source/client/features/family-reports/report-actions';
import type { Report } from '#source/client/scenes/family-reports/report-types';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { neededFile } from '#source/client/app/lazy-parts';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { DownloadButton, DownloadStage } from '#source/client/design-system/download-button';
import { Field } from '#source/client/design-system/field';
import { HelpNote } from '#source/client/design-system/help-note';
import { Select } from '#source/client/design-system/select';
import { Paragraph } from '#source/client/design-system/typography';
import { WindowHeight, WindowTop, WindowWidth } from '#source/client/design-system/window';
import { PageWindow } from '#source/client/features/common/page-window';
import { personOptions, personSearch } from '#source/client/features/common/person-choices';
import { useWrittenFile } from '#source/client/features/common/use-written-file';
import { DescendantsBody } from '#source/client/features/family-reports/descendants-body';
import { FamilySheetBody } from '#source/client/features/family-reports/family-sheet-body';
import { useTrail } from '#source/client/features/family-reports/use-trail';
import { openedReport } from '#source/client/scenes/family-reports/opened-report';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  descendantsTexts,
  familySheetTexts,
  reportFileName,
  reportTexts,
} from '#source/client/texts/family-reports-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const PDF_TYPE = 'application/pdf';
const downloadTexts = {
  [DownloadStage.FAILED]: reportTexts.failure,
  [DownloadStage.READY]: reportTexts.save,
  [DownloadStage.WORKING]: reportTexts.preparing,
} satisfies Record<DownloadStage, string>;
const kindTexts = {
  [ReportKind.DESCENDANTS]: { label: descendantsTexts.person, title: descendantsTexts.title },
  [ReportKind.FAMILY_SHEET]: { label: familySheetTexts.couple, title: familySheetTexts.title },
} satisfies Record<ReportKind, KindTexts>;

export function ReportScreen({ onClose, value }: ScreenProps): ReactNode {
  const known = useFamily();
  const report = useMemo(() => reportOf(known, value), [known, value]);
  const { back, follow } = useTrail(value);
  const { file, onRetry } = useWrittenFile(useMemo(() => fileOf(report), [report]));
  const actions: ReportActions = {
    onOpenDocument: (id) => pageAction('openDocument')(id),
    onOpenPerson: (id) => {
      onClose();
      pageAction('openPerson')(id);
      pageAction('selectPerson')(id);
    },
    onOpenSheet: (couple) => follow([ReportKind.FAMILY_SHEET, couple].join(VALUE_SEPARATOR)),
  };
  return (
    <PageWindow
      back={back == null ? undefined : { label: pageCopy.reportBack, onPress: back }}
      foot={<DownloadButton file={file} onRetry={onRetry} texts={downloadTexts} />}
      height={WindowHeight.STEADY}
      help={<ReadingHelp texts={report.helpTexts} />}
      title={kindTexts[report.content.kind].title}
      top={<ReportChoices report={report} />}
      topLook={WindowTop.CHOICES}
      width={WindowWidth.LARGE}
    >
      <ReportBody actions={actions} report={report} />
    </PageWindow>
  );
}

function ReadingHelp({ texts }: ReadingHelpProps): ReactNode {
  return (
    <HelpNote.Button label={pageCopy.reportHelp} mark={panelCopy.questionMark}>
      {texts.map((text) => (
        <Paragraph key={text}>{text}</Paragraph>
      ))}
    </HelpNote.Button>
  );
}

function ReportBody({ actions, report: { content } }: ReportBodyProps): ReactNode {
  switch (content.kind) {
    case ReportKind.DESCENDANTS:
      return <DescendantsBody actions={actions} report={content.report} />;
    case ReportKind.FAMILY_SHEET:
      return <FamilySheetBody actions={actions} contents={content.contents} />;
  }
}

function ReportChoices({ report }: ReportChoicesProps): ReactNode {
  const { chosen, chosenUnion, content, options, unions } = report;
  const people = useMemo(() => personOptions(options), [options]);
  const follow = (ids: ReadonlyArray<string>): void =>
    showWindow(WindowName.REPORT, [content.kind, ...ids].join(VALUE_SEPARATOR));
  return (
    <>
      <Field label={kindTexts[content.kind].label}>
        {({ id, labelId }) => (
          <Select
            id={id}
            labelId={labelId}
            onChange={(value) => follow([value])}
            options={people}
            search={personSearch}
            value={chosen}
          />
        )}
      </Field>
      {unions.length === 0 ? null : (
        <Field label={descendantsTexts.union}>
          {({ id, labelId }) => (
            <Select
              id={id}
              labelId={labelId}
              onChange={(value) => follow(value.length === 0 ? [chosen] : [chosen, value])}
              options={unions}
              value={chosenUnion}
            />
          )}
        </Field>
      )}
    </>
  );
}

function fileOf({ title, write }: Report): FileSource {
  return {
    name: reportFileName(title),
    type: PDF_TYPE,
    write: async () => new Uint8Array(await neededFile(write)),
  };
}

function reportOf(_family: Family, address: string): Report {
  return openedReport(address);
}

type KindTexts = { label: string; title: string };

type ReadingHelpProps = { texts: ReadonlyArray<string> };

type ReportBodyProps = { actions: ReportActions; report: Report };

type ReportChoicesProps = { report: Report };
