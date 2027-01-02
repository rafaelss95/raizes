import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Discovery, Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { startStories } from '#source/client/stories/stories-window';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { discoveryFamilyWith, discoveryOf } from '#tests/support/discovery-family';
import { storyFamily, storyFamilyWith } from '#tests/support/story-family';

const discoveries = [
  discoveryOf(DiscoveryTopic.WORK),
  discoveryOf(DiscoveryTopic.SLAVERY, {
    account: 'Written names\nOther names',
    documentIds: ['list', 'other-list'],
  }),
];
const openDocument = vi.fn<(id: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const { best, branches, discoveries: discoveriesTab } = storiesTexts.tabs;
const toldCases = [DiscoveryTopic.CRIME, DiscoveryTopic.DISPUTE, DiscoveryTopic.WORK].map((topic) =>
  discoveryOf(topic, { documentIds: ['list'] }),
);

function bodyText(): string {
  return screen.getByTestId('window-body').textContent;
}

async function openDiscoveries(told: ReadonlyArray<Discovery> = discoveries): Promise<void> {
  await openStories(discoveryFamilyWith({ discoveries: told }));
  await press(discoveriesTab);
}

async function openStories(family: Family = storyFamily): Promise<void> {
  setFamily(family);
  await settled(() => pageAction('openStories')());
}

async function press(name: string): Promise<void> {
  await settled(() => screen.getByRole('button', { name }).click());
}

async function pressPerson(id: string): Promise<void> {
  const links = screen.getAllByRole('link').filter(({ dataset }) => dataset.menuTarget === id);
  await settled(() => links.at(0)?.click());
}

function pressedTabs(): ReadonlyArray<string> {
  return within(screen.getByRole('dialog'))
    .getAllByRole('button', { pressed: true })
    .map(({ textContent }) => textContent);
}

function shownValue(): string | undefined {
  return openWindows().get(WindowName.STORIES);
}

function tabNames(label: string): ReadonlyArray<string> {
  return within(screen.getByRole('group', { name: label }))
    .getAllByRole('button')
    .map(({ textContent }) => textContent);
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  openDocument.mockClear();
  openPerson.mockClear();
  await settled(startStories);
  registerPageActions({ openDocument, openPerson });
});

afterEach(() => settled(() => closeWindow(WindowName.STORIES)));

test('opens on the first branch and changes to another one', async () => {
  await openStories();
  await press(branches);
  expect(pressedTabs()).toStrictEqual([branches, 'Lago']);
  expect(bodyText()).toContain('Abel Lago');
  await press('Vale');
  expect(pressedTabs()).toStrictEqual([branches, 'Vale']);
  expect(bodyText()).not.toContain('Abel Lago');
  expect(shownValue()).toBe('vale');
});

test('opens on the best stories and leaves the branches one press away', async () => {
  await openStories(discoveryFamilyWith({ discoveries: toldCases }));
  expect(pressedTabs()).toStrictEqual([best]);
  expect(tabNames(storiesTexts.tabsLabel)).toStrictEqual([best, branches, discoveriesTab]);
  expect(bodyText()).toContain('About crime');
  expect(shownValue()).toBe('');
  await press(branches);
  expect(pressedTabs()).toContain(branches);
  expect(shownValue()).toBe('branches');
  await press(best);
  expect(pressedTabs()).toStrictEqual([best]);
});

test('opens on the branches of a family without any whole story', async () => {
  const people = storyFamilyWith({ founder: { places: [] } }).people.slice(0, 1);
  await openStories({
    ...storyFamily,
    branches: [],
    documents: [],
    people,
    startPersonId: 'founder',
  });
  expect(tabNames(storiesTexts.tabsLabel)).toStrictEqual([branches, discoveriesTab]);
  expect(shownValue()).toBe('branches');
});

test('opens the discoveries on the records and changes to another topic', async () => {
  await openDiscoveries();
  expect(bodyText()).toContain('Abel Lago, 89 anos');
  expect(shownValue()).toBe('discoveries');
  await press(discoveriesTexts.tabs.work);
  expect(bodyText()).toContain('About work');
  expect(shownValue()).toBe('discoveries,work');
});

test('shows the written names and each document by its year', async () => {
  await openDiscoveries();
  await press(discoveriesTexts.tabs.slavery);
  expect(screen.getByText('Written names')).toBeVisible();
  expect(screen.getByText('Other names')).toBeVisible();
  expect(bodyText()).toContain(discoveriesTexts.slaveryIntroduction);
  const years = ['1820', '1825'].map((year) => screen.getByText(year));
  await settled(() => years.at(0)?.click());
  expect(openDocument).toHaveBeenCalledWith('list');
});

test('has no topic without content', async () => {
  await openDiscoveries([]);
  const names = tabNames(discoveriesTexts.tabsLabel);
  expect(names).toContain(discoveriesTexts.tabs.cases);
  expect(names).not.toContain(discoveriesTexts.tabs.slavery);
  await settled(() => showWindow(WindowName.STORIES, 'discoveries,slavery'));
  expect(shownValue()).toBe('discoveries');
});

test('opens a person from a branch and from a discovery', async () => {
  await openStories();
  await press(branches);
  await pressPerson('traveler');
  expect(openPerson).toHaveBeenLastCalledWith('traveler');
  expect(openWindows().has(WindowName.STORIES)).toBe(false);
  await openDiscoveries();
  await press(discoveriesTexts.tabs.cases);
  await pressPerson('founder');
  expect(openPerson).toHaveBeenLastCalledWith('founder');
  expect(openWindows().has(WindowName.STORIES)).toBe(false);
});
