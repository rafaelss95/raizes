import type { MockInstance } from 'vitest';
import { expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { PersonAction } from '#source/client/context-menu/person-action';
import { runPersonAction } from '#source/client/context-menu/person-actions';
import { Filiation } from '#source/client/family/document-record';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { exportReportTexts } from '#source/client/texts/export-window-texts';
import { familySheetTexts, reportTexts } from '#source/client/texts/family-reports-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const HISTORY_IN_MILLISECONDS = 100;
const guestFamily = { ...sceneFamily, isGuest: true };

async function savedText(createAddress: MockInstance<CreateAddress>): Promise<string> {
  await vi.waitFor(() => expect(controlOf('report-save').hidden).toBe(false));
  const file = createAddress.mock.calls.at(-1)?.at(0);
  if (!(file instanceof File)) {
    throw new TypeError('The report has no file.');
  }
  const pages = await pageTexts(new Uint8Array(await file.arrayBuffer()));
  return pages.join('\n');
}

function peopleListed(): ReadonlyArray<string> {
  return controlsLike({ data: { person: anyValue } }).flatMap(({ dataset }) =>
    dataset.person == null ? [] : [dataset.person],
  );
}

test.each(Object.values(ReportKind))('opens %s from the ways to export', async (kind) => {
  const { history } = openWholePage();
  pageAction('openExport')();
  press({ data: { report: kind } });
  await vi.dynamicImportSettled();
  expect(controlOf('export-modal').hidden).toBe(true);
  expect(controlOf('report-modal').hidden).toBe(false);
  expect(controlOf('report-title').textContent).toBe(exportReportTexts[kind].name);
  vi.advanceTimersByTime(HISTORY_IN_MILLISECONDS);
  expect(history.address.searchParams.get('report')).toContain(kind);
});

test('shows the descendants and writes the same people in the PDF', async () => {
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  openWholePage();
  pageAction('openReport')('descendants,grandfather');
  await vi.dynamicImportSettled();
  const body = controlOf('report-body').textContent;
  const text = await savedText(createAddress);
  for (const expected of ['2 gerações', '1.1.2', 'Caio Vale Lago']) {
    expect(body).toContain(expected);
    expect(text).toContain(expected);
  }
  expect(controlOf('report-save')).toHaveProperty('download', 'Descendentes de Gil Lago Filho.pdf');
});

test('tells in the list when the parents were not married', async () => {
  const filiations = [{ paper: 'batismo de 1930', told: Filiation.NATURAL }];
  openWholePage({ family: familyWithPerson('father', { filiations, isDeceased: true }) });
  pageAction('openReport')('descendants,grandfather');
  await vi.dynamicImportSettled();
  expect(controlOf('report-body').textContent).toContain(filiationTexts.reported.natural);
});

test('opens the sheet of a family and goes back', async () => {
  openWholePage();
  pageAction('openReport')('descendants,grandfather');
  await vi.dynamicImportSettled();
  expect(controlOf('report-back').hidden).toBe(true);
  press({ data: { sheet: 'father,stepmother' } });
  expect(controlOf('report-title').textContent).toBe(familySheetTexts.title);
  controlOf('report-back').click();
  expect(controlOf('report-body').textContent).toContain('1.1.2');
  expect(controlOf('report-back').hidden).toBe(true);
});

test('writes the couple, the children and the documents in one page', async () => {
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  openWholePage();
  pageAction('openReport')('family-sheet,grandfather,grandmother');
  await vi.dynamicImportSettled();
  const text = await savedText(createAddress);
  for (const expected of ['Gil Lago Filho', 'Helena Serra Lago', 'Beto Lago', 'Sample book']) {
    expect(controlOf('report-body').textContent).toContain(expected);
    expect(text).toContain(expected);
  }
});

test('opens the person that the report names', async () => {
  openWholePage();
  pageAction('openReport')('descendants,grandfather');
  await vi.dynamicImportSettled();
  press({ data: { person: 'half' } });
  expect(controlOf('report-modal').hidden).toBe(true);
  expect(controlOf('person-panel').textContent).toContain('Caio Vale Lago');
});

test('offers to write the file again when it fails', async () => {
  openWholePage();
  const createAddress = vi.spyOn(URL, 'createObjectURL').mockImplementationOnce(() => {
    throw new TypeError('The browser refused the file.');
  });
  pageAction('openReport')('descendants,grandfather');
  await vi.waitFor(() => expect(controlOf('report-retry').textContent).toBe(reportTexts.failure));
  controlOf('report-retry').click();
  await vi.waitFor(() => expect(controlOf('report-save').hidden).toBe(false));
  expect(createAddress).toHaveBeenCalledTimes(2);
});

test('opens both from the sheet of a person, for a guest too', async () => {
  openWholePage({ family: guestFamily, search: '?person=father' });
  runPersonAction(PersonAction.DESCENDANTS, 'father');
  await vi.dynamicImportSettled();
  expect(peopleListed()).toContain('half');
  press({ data: { sheet: 'father,mother' } });
  expect(controlOf('report-title').textContent).toBe(familySheetTexts.title);
  expect(controlOf('report-body').textContent).not.toContain(familySheetTexts.unionWith);
});

test('starts from the chosen couple only', async () => {
  openWholePage();
  pageAction('openReport')('descendants,father,stepmother');
  await vi.dynamicImportSettled();
  const body = controlOf('report-body').textContent;
  expect(body).toContain('Caio Vale Lago');
  expect(body).not.toContain('Ana Clara do Bosque Lago');
});

type CreateAddress = typeof URL.createObjectURL;
