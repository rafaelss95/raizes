import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { Filiation } from '#source/client/family/document-record';
import { setFamily } from '#source/client/family/family-store';
import { startReports } from '#source/client/scenes/family-reports/report-window';
import {
  descendantsTexts,
  familySheetTexts,
  reportTexts,
} from '#source/client/texts/family-reports-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const FILE_ADDRESS = 'blob:report';
const openDocument = vi.fn<(id: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();
const createAddress = vi.fn<typeof URL.createObjectURL>();
const revokeAddress = vi.fn<typeof URL.revokeObjectURL>();

function isBackShown(): boolean {
  return screen.queryByRole('button', { name: pageCopy.reportBack }) != null;
}

async function openReport(address?: string, family: Family = sceneFamily): Promise<void> {
  setFamily(family);
  viewState.rootId = family.startPersonId;
  await settled(() => pageAction('openReport')(address));
}

async function press(name: string): Promise<void> {
  const [button] = screen.getAllByRole('button', { name: new RegExp(name, 'u') });
  await settled(() => button?.click());
}

async function savedText(): Promise<string> {
  await screen.findByRole('link', { name: reportTexts.save });
  const file = createAddress.mock.calls.at(-1)?.at(0);
  expect.assert(file instanceof File);
  const pages = await pageTexts(new Uint8Array(await file.arrayBuffer()));
  return pages.join('\n');
}

function windowText(): string {
  return screen.getByRole('dialog').textContent;
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  for (const mock of [createAddress, openDocument, openPerson, revokeAddress, selectPerson]) {
    mock.mockReset();
  }
  createAddress.mockReturnValue(FILE_ADDRESS);
  Object.assign(URL, { createObjectURL: createAddress, revokeObjectURL: revokeAddress });
  await settled(startReports);
  registerPageActions({ openDocument, openPerson, selectPerson });
});

afterEach(() => settled(() => closeWindow(WindowName.REPORT)));

test('shows the descendants and writes the same people in the PDF', async () => {
  await openReport('descendants,grandfather');
  const text = await savedText();
  for (const expected of ['2 gerações', '1.1.2', 'Caio Vale Lago']) {
    expect(windowText()).toContain(expected);
    expect(text).toContain(expected);
  }
  const save = screen.getByRole('link', { name: reportTexts.save });
  expect(save).toHaveAttribute('download', 'Descendentes de Gil Lago Filho.pdf');
  expect(save).toHaveAttribute('data-file');
  expect(save).toHaveAttribute('href', FILE_ADDRESS);
});

test('starts from the oldest line and keeps the address of what it shows', async () => {
  await openReport();
  expect(openWindows().get(WindowName.REPORT)).toMatch(/^descendants,\w/u);
});

test('stays closed for the sheet of a family without couples', async () => {
  const people = sceneFamily.people.filter(({ id }) => id === 'companion');
  const alone = { ...sceneFamily, people, startPersonId: 'companion' };
  await openReport('family-sheet,father,mother', alone);
  expect(openWindows().has(WindowName.REPORT)).toBe(false);
});

test('tells in the list when the parents were not married', async () => {
  const filiations = [{ paper: 'batismo de 1930', told: Filiation.NATURAL }];
  await openReport(
    'descendants,grandfather',
    familyWithPerson('father', { filiations, isDeceased: true }),
  );
  expect(windowText()).toContain(filiationTexts.reported.natural);
});

test('opens the sheet of a family and goes back', async () => {
  await openReport('descendants,grandfather');
  expect(isBackShown()).toBe(false);
  await press(familySheetTexts.viewSheet);
  expect(screen.getByRole('dialog', { name: familySheetTexts.title })).toBeVisible();
  await press(pageCopy.reportBack);
  expect(windowText()).toContain('1.1.2');
  expect(isBackShown()).toBe(false);
  await press(familySheetTexts.viewSheet);
  await openReport('descendants,grandfather');
  expect(isBackShown()).toBe(false);
});

test('writes the couple, the children and the documents in one page', async () => {
  await openReport('family-sheet,grandfather,grandmother');
  const text = await savedText();
  for (const expected of ['Gil Lago Filho', 'Helena Serra Lago', 'Beto Lago', 'Sample book']) {
    expect(windowText()).toContain(expected);
    expect(text).toContain(expected);
  }
  await press('Sample book');
  expect(openDocument).toHaveBeenCalledWith('book');
});

test('opens the person that the report names', async () => {
  await openReport('descendants,grandfather');
  await press('Caio Vale Lago');
  expect(openWindows().has(WindowName.REPORT)).toBe(false);
  expect(openPerson).toHaveBeenCalledWith('half');
  expect(selectPerson).toHaveBeenCalledWith('half');
});

test('offers to write the file again when it fails', async () => {
  createAddress.mockImplementation(() => {
    throw new TypeError('The browser refused the file.');
  });
  await openReport('descendants,grandfather');
  await screen.findByRole('button', { name: reportTexts.failure });
  createAddress.mockReset().mockReturnValue(FILE_ADDRESS);
  await press(reportTexts.failure);
  await screen.findByRole('link', { name: reportTexts.save });
  expect(createAddress).toHaveBeenCalledOnce();
});

test('forgets the file when the window closes', async () => {
  await openReport('descendants,grandfather');
  await screen.findByRole('link', { name: reportTexts.save });
  await settled(() => closeWindow(WindowName.REPORT));
  await waitFor(() => expect(revokeAddress).toHaveBeenCalledWith(FILE_ADDRESS));
});

test('keeps what is closed to a guest out of the sheet', async () => {
  await openReport('family-sheet,father,mother', { ...sceneFamily, isGuest: true });
  expect(windowText()).not.toContain(familySheetTexts.unionWith);
});

test('chooses who the report starts from and with whom', async () => {
  await openReport('descendants,father');
  const union = screen.getByRole('combobox', { name: descendantsTexts.union });
  await openList(union);
  await settled(() => pressOption(/Vale/u));
  expect(openWindows().get(WindowName.REPORT)).toBe('descendants,father,stepmother');
  expect(windowText()).toContain('Caio Vale Lago');
  expect(windowText()).not.toContain('Ana Clara do Bosque Lago');
});

test('explains how to read the report', async () => {
  await openReport('descendants,grandfather');
  const help = screen.getByRole('button', { name: pageCopy.reportHelp });
  fireEvent.click(help);
  const note = screen.getByRole('dialog', { name: pageCopy.reportHelp });
  expect(note).toHaveTextContent(/mostra o caminho/u);
});
