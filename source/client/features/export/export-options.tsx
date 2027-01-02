import type { ReactNode } from 'react';
import type { ExportOptionText } from '#source/client/texts/export-window-texts';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { viewState } from '#source/client/app/view-state';
import { OptionCard, OptionCards } from '#source/client/design-system/option-card';
import { OptionSubject } from '#source/client/design-system/option-drawing';
import { ExportScreen, isFamilyScreen } from '#source/client/export/export-screens';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  exportOptionTexts,
  exportReportTexts,
  exportWindowTexts,
} from '#source/client/texts/export-window-texts';

const screenOptions = [
  { screen: ExportScreen.IMAGE, subject: OptionSubject.PICTURE },
  { screen: ExportScreen.PRINT, subject: OptionSubject.PRINTER },
  { screen: ExportScreen.FILE, subject: OptionSubject.FILE },
] as const;
const reportOptions = [
  { kind: ReportKind.DESCENDANTS, subject: OptionSubject.DESCENDANTS },
  { kind: ReportKind.FAMILY_SHEET, subject: OptionSubject.FAMILY_SHEET },
] as const;

export function ExportOptions({ onClose }: ExportOptionsProps): ReactNode {
  const isGuest = useFamily().isGuest === true;
  return (
    <OptionCards>
      {screenOptions.map(({ screen, subject }) => (
        <ExportOption
          isLocked={isGuest && isFamilyScreen(screen)}
          key={screen}
          onPress={() => showWindow(WindowName.EXPORT, screen)}
          subject={subject}
          text={exportOptionTexts[screen]}
        />
      ))}
      {reportOptions.map(({ kind, subject }) => (
        <ExportOption
          isLocked={false}
          key={kind}
          onPress={() => {
            onClose();
            pageAction('openReport')(kind);
          }}
          subject={subject}
          text={exportReportTexts[kind]}
        />
      ))}
      <ExportOption
        isLocked={isGuest}
        onPress={() => {
          onClose();
          pageAction('openDossier')(viewState.rootId);
        }}
        subject={OptionSubject.FOLDER}
        text={exportWindowTexts.dossier}
      />
    </OptionCards>
  );
}

function ExportOption({ isLocked, onPress, subject, text }: ExportOptionProps): ReactNode {
  return (
    <OptionCard
      isLocked={isLocked}
      name={text.name}
      note={isLocked ? exportWindowTexts.familyOnly : text.explanation}
      onPress={onPress}
      subject={subject}
    />
  );
}

type ExportOptionProps = {
  isLocked: boolean;
  onPress: () => void;
  subject: OptionSubject;
  text: ExportOptionText;
};

type ExportOptionsProps = { onClose: () => void };
