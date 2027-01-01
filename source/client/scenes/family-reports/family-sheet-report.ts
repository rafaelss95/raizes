import type { Couple } from '#source/client/family/couples';
import type { Report, ReportOption } from '#source/client/scenes/family-reports/report-types';
import { viewState } from '#source/client/app/view-state';
import { allCouples, coupleIn } from '#source/client/family/couples';
import { personOf } from '#source/client/family/family-store';
import { familySheetHtml } from '#source/client/scenes/family-reports/family-sheet-markup';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { sheetContents } from '#source/client/scenes/family-reports/sheet-contents';
import { childrenTexts } from '#source/client/texts/children-texts';
import { coupleNames, familySheetTitle } from '#source/client/texts/family-reports-texts';

function familySheetOptions(): ReadonlyArray<ReportOption> {
  return allCouples().map(({ ids, value }) => ({ label: coupleNames(namesOf(ids)), value }));
}

export function openedFamilySheet(value: string): Report | null {
  const couple = coupleIn(value) ?? coupleIn(viewState.rootId) ?? allCouples().at(0);
  return couple == null ? null : reportOf(couple);
}

function namesOf(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  return ids.map((id) => personOf(id).name);
}

function reportOf(couple: Couple): Report {
  const contents = sheetContents(couple);
  const title = familySheetTitle(namesOf(couple.ids));
  return {
    bodyHtml: familySheetHtml(contents),
    chosen: couple.value,
    chosenUnion: '',
    helpTexts: [childrenTexts.order, childrenTexts.names],
    kind: ReportKind.FAMILY_SHEET,
    options: familySheetOptions(),
    title,
    unions: [],
    value: couple.value,
    write: async (): Promise<Uint8Array> => {
      const { familySheetPdf } =
        await import('#source/client/scenes/family-reports/family-sheet-pages');
      return familySheetPdf(contents, title);
    },
  };
}
