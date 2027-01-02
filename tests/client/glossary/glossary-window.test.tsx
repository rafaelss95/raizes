import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { glossaryTexts } from '#source/client/texts/glossary-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { glossaryFamily } from '#tests/support/glossary-family';

const DOCUMENT_COUNT = 2;
const words = ['Alferes', 'Dito', 'Inventariante', 'Ordenanças', 'Suplicante'];
const closeDocument = vi.fn<() => void>();
const openDocument = vi.fn<PageActions['openDocument']>();
const openPerson = vi.fn<(id: string) => void>();
const scrollIntoView = vi.fn<(place: object) => void>();
const selectPerson = vi.fn<(id: string) => void>();

function countOf(name: string): HTMLElement {
  return within(wordOf(name)).getByRole('button', { name: /^\d/u });
}

function linksIn(name: string): ReadonlyArray<HTMLElement> {
  return within(wordOf(name)).queryAllByTestId('term-link');
}

function listedWords(): ReadonlyArray<string | null> {
  return screen.queryAllByRole('term').map(({ textContent }) => textContent);
}

async function openGlossary(wordId = ''): Promise<void> {
  await settled(() => pageAction('openGlossary')(wordId));
}

async function press(element: HTMLElement | undefined): Promise<void> {
  await settled(() => element?.click());
}

async function search(text: string): Promise<void> {
  const field = screen.getByRole('searchbox', { name: pageCopy.glossarySearch });
  await settled(() => {
    fireEvent.change(field, { target: { value: text } });
  });
}

function wordOf(name: string): HTMLElement {
  return screen.getAllByTestId('term')[words.indexOf(name)] ?? document.body;
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = scrollIntoView;
  setFamily(glossaryFamily());
  registerWindow(WindowName.DOCUMENT, { close: closeDocument, open: vi.fn<() => void>() });
  await settled(startGlossary);
  registerPageActions({ openDocument, openPerson, selectPerson });
});

afterEach(() =>
  settled(() => {
    closeWindow(WindowName.GLOSSARY);
    closedWindow(WindowName.DOCUMENT);
  }),
);

test('lists the words by letter and searches one', async () => {
  await openGlossary();
  expect(listedWords()).toStrictEqual(words);
  expect(screen.getByTestId('count')).toHaveTextContent(`${String(words.length)} palavras`);
  expect(
    screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent),
  ).toStrictEqual([...new Set(words.map((word) => word.charAt(0)))]);
  await search('SUPPLIC');
  expect(listedWords()).toStrictEqual(['Suplicante']);
  expect(screen.getByTestId('count')).toHaveTextContent('1 palavra');
  await search('nothing here');
  expect(screen.getByTestId('empty')).toHaveTextContent(glossaryTexts.empty);
});

test('shows where a word is and hides it again', async () => {
  await openGlossary();
  const count = countOf('Alferes');
  expect(count).toHaveTextContent('2 documentos e 1 ficha');
  expect(count).toHaveAttribute('aria-expanded', 'false');
  await press(count);
  expect(count).toHaveAttribute('aria-expanded', 'true');
  expect(linksIn('Alferes')).toHaveLength(DOCUMENT_COUNT + 1);
  await press(count);
  expect(linksIn('Alferes')).toHaveLength(0);
});

test('opens a person and leaves the window and the document', async () => {
  await openGlossary();
  await press(countOf('Ordenanças'));
  await press(linksIn('Ordenanças').at(0));
  expect(openWindows().has(WindowName.GLOSSARY)).toBe(false);
  expect(closeDocument).toHaveBeenCalledOnce();
  expect(openPerson).toHaveBeenCalledWith('grandfather');
  expect(selectPerson).toHaveBeenCalledWith('grandfather');
});

test('keeps the list under the document it opens, on the word as it is written there', async () => {
  await openGlossary();
  await press(countOf('Dito'));
  await press(linksIn('Dito').at(0));
  expect(openDocument).toHaveBeenCalledWith('book', { searchText: 'dito' });
  expect(openWindows().has(WindowName.GLOSSARY)).toBe(true);
});

test('opens over a document on the word it was asked for, and gives place to another', async () => {
  await settled(() => openedWindow(WindowName.DOCUMENT, 'older'));
  await openGlossary('dito');
  expect(openWindows().get(WindowName.GLOSSARY)).toBe('dito');
  expect(screen.getByRole('dialog')).toHaveAttribute('data-layer', 'above');
  expect(wordOf('Dito')).toHaveAttribute('aria-current', 'true');
  expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'center' });
  await press(countOf('Dito'));
  await press(linksIn('Dito').at(0));
  expect(openWindows().has(WindowName.GLOSSARY)).toBe(false);
  expect(openDocument).toHaveBeenCalledWith('book', { searchText: 'dito' });
});

test('starts again when it is opened from a document that it is under', async () => {
  await openGlossary();
  await search('alferes');
  await settled(() => openedWindow(WindowName.DOCUMENT, 'older'));
  await openGlossary('');
  expect(listedWords()).toStrictEqual(words);
  expect(screen.getByRole('dialog')).toHaveAttribute('data-layer', 'above');
});

test('takes a word it does not know out of the address', async () => {
  await settled(() => showWindow(WindowName.GLOSSARY, 'unknown'));
  expect(openWindows().get(WindowName.GLOSSARY)).toBe('');
});
