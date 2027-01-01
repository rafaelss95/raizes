import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { startOrigins } from '#source/client/origins/origins-window';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlLike,
  controlOf,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { familyWith } from '#tests/support/linked-family';

const openPerson = vi.fn<(id: string) => void>();
const proven = { proof: Proof.ORIGINAL };

function bodyText(): string {
  return controlOf('origins-body').textContent;
}

function bornIn(place: string): Partial<Person> {
  return { places: [{ fact: LifeFact.BIRTH, label: 'Born', place }], ...proven };
}

function openWith(family: Family, key = ''): void {
  setFamily(family);
  pageAction('openOrigins')(key);
}

function sampleOrigins(): Family {
  return familyWith({
    child: proven,
    father: bornIn('Porto, Portugal'),
    grandfather: bornIn('Recife, PE, Brasil'),
  });
}

beforeEach(() => {
  viewState.rootId = 'child';
  viewState.confirmations = [LinkLevel.DOCUMENT, LinkLevel.FAMILY];
  showControlsPage();
  showAddress('');
  setFamily(sampleOrigins());
  startOrigins();
  registerPageActions({ openPerson });
});

test('shows each place beside what nobody knows, and says it is not genetics', () => {
  openWith(sampleOrigins());
  expect(bodyText()).toMatch(/Brasil\s*25%/u);
  expect(bodyText()).toMatch(/Portugal\s*25%/u);
  expect(bodyText()).toMatch(/Ainda não sabemos\s*50%/u);
  expect(bodyText()).toContain(ancestorOriginTexts.disclaimer);
});

test('leads from a place to its people, back, and to the sheet of one of them', () => {
  openWith(sampleOrigins());
  controlLike({ data: { origin: 'portugal,porto' } }).fire('click');
  expect(openWindows().get(WindowName.ORIGINS)).toBe('portugal,porto');
  expect(bodyText()).toContain('Helena Serra Lago');
  expect(bodyText()).toContain(
    ancestorOriginTexts.childClue(ancestorOriginTexts.childWords.masculine, 'Beto'),
  );
  controlLike({ data: { back: '' } }).fire('click');
  expect(openWindows().get(WindowName.ORIGINS)).toBe('');
  controlLike({ data: { origin: UNKNOWN_KEY } }).fire('click');
  controlLike({ data: { personId: 'mother' } }).fire('click');
  expect(openPerson).toHaveBeenCalledWith('mother');
  expect(controlOf('origins-modal').hidden).toBe(true);
});

test('lists the people of a country by region', () => {
  openWith(sampleOrigins(), 'brasil');
  expect(bodyText()).toMatch(/Pernambuco\s*25%/u);
  expect(bodyText()).toContain('Gil Lago Filho');
});

test('opens the whole window when the address names a place that is not there', () => {
  openWith(sampleOrigins(), 'nowhere');
  expect(openWindows().get(WindowName.ORIGINS)).toBe('');
  expect(bodyText()).toContain(ancestorOriginTexts.disclaimer);
});

test('tells a guest nothing about someone alive', () => {
  const family = familyWith({
    child: proven,
    father: proven,
    grandfather: bornIn('Recife, PE, Brasil'),
    mother: bornIn('Madrid, Espanha'),
  });
  openWith({ ...family, isGuest: true });
  expect(bodyText()).toContain(ancestorOriginTexts.reserved);
  expect(bodyText()).not.toContain('Espanha');
  expect(bodyText()).not.toMatch(/Ainda não sabemos\s*\d/u);
});

test('follows the filter of the tree', () => {
  viewState.confirmations = Object.values(LinkLevel);
  openWith(sampleOrigins());
  expect(bodyText()).toContain(ancestorOriginTexts.countedLevels(LinkLevel.PROBABLE));
});
