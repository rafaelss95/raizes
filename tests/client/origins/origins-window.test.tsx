import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { startOrigins } from '#source/client/origins/origins-window';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { windowTitles } from '#source/client/texts/window-titles';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { familyWith } from '#tests/support/linked-family';

const openPerson = vi.fn<(id: string) => void>();
const proven = { proof: Proof.ORIGINAL };

function bodyText(): string {
  return screen.getByRole('dialog').textContent;
}

function bornIn(place: string): Partial<Person> {
  return { places: [{ fact: LifeFact.BIRTH, label: 'Born', place }], ...proven };
}

async function openWith(family: Family, key = ''): Promise<void> {
  setFamily(family);
  await settled(() => pageAction('openOrigins')(key));
}

async function press(name: RegExp): Promise<void> {
  await settled(() => within(screen.getByRole('dialog')).getByRole('button', { name }).click());
}

function sampleOrigins(): Family {
  return familyWith({
    child: proven,
    father: bornIn('Porto, Portugal'),
    grandfather: bornIn('Recife, PE, Brasil'),
  });
}

beforeEach(async () => {
  vi.clearAllMocks();
  viewState.rootId = 'child';
  viewState.confirmations = [LinkLevel.DOCUMENT, LinkLevel.FAMILY];
  showScreenPage();
  showAddress('/');
  setFamily(sampleOrigins());
  await settled(startOrigins);
  registerPageActions({ openPerson });
});

afterEach(() => settled(() => closeWindow(WindowName.ORIGINS)));

test('shows each place beside what nobody knows, and says it is not genetics', async () => {
  await openWith(sampleOrigins());
  expect(bodyText()).toMatch(/Brasil\s*25%/u);
  expect(bodyText()).toMatch(/Portugal\s*25%/u);
  expect(bodyText()).toMatch(/Ainda não sabemos\s*50%/u);
  expect(bodyText()).toContain(ancestorOriginTexts.disclaimer);
  expect(screen.getByRole('img', { name: ancestorOriginTexts.chart })).toBeVisible();
});

test('explains the count in a note', async () => {
  await openWith(sampleOrigins());
  const label = panelCopy.helpWith(ancestorOriginTexts.helpLabel);
  await press(new RegExp(label, 'u'));
  const [firstText = ''] = ancestorOriginTexts.help('25%', '12,5%');
  expect(screen.getByRole('dialog', { name: label })).toHaveTextContent(firstText);
});

test('leads from a place to its people, back, and to the sheet of one of them', async () => {
  await openWith(sampleOrigins());
  await press(/^Porto/u);
  expect(openWindows().get(WindowName.ORIGINS)).toBe('portugal,porto');
  expect(bodyText()).toContain('Helena Serra Lago');
  expect(bodyText()).toContain(
    ancestorOriginTexts.childClue(ancestorOriginTexts.childWords.masculine, 'Beto'),
  );
  await press(new RegExp(windowTitles.origins, 'u'));
  expect(openWindows().get(WindowName.ORIGINS)).toBe('');
  await press(new RegExp(ancestorOriginTexts.unknown, 'u'));
  expect(openWindows().get(WindowName.ORIGINS)).toBe(UNKNOWN_KEY);
  await press(new RegExp(personOf('mother').name, 'u'));
  expect(openPerson).toHaveBeenCalledWith('mother');
  expect(openWindows().has(WindowName.ORIGINS)).toBe(false);
});

test('lists the people of a country by region', async () => {
  await openWith(sampleOrigins(), 'brasil');
  expect(bodyText()).toMatch(/Pernambuco\s*25%/u);
  expect(bodyText()).toContain('Gil Lago Filho');
});

test('opens the whole window when the address names a place that is not there', async () => {
  await openWith(sampleOrigins(), 'nowhere');
  expect(openWindows().get(WindowName.ORIGINS)).toBe('');
  expect(bodyText()).toContain(ancestorOriginTexts.disclaimer);
});

test('tells a guest nothing about someone alive', async () => {
  const family = familyWith({
    child: proven,
    father: proven,
    grandfather: bornIn('Recife, PE, Brasil'),
    mother: bornIn('Madrid, Espanha'),
  });
  await openWith({ ...family, isGuest: true });
  expect(bodyText()).toContain(ancestorOriginTexts.reserved);
  expect(bodyText()).not.toContain('Espanha');
  expect(bodyText()).not.toMatch(/Ainda não sabemos\s*\d/u);
});

test('follows the filter of the tree', async () => {
  viewState.confirmations = Object.values(LinkLevel);
  await openWith(sampleOrigins());
  expect(bodyText()).toContain(ancestorOriginTexts.countedLevels(LinkLevel.PROBABLE));
});
