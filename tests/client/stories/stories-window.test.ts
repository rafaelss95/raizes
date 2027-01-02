import { expect, test } from 'vitest';
import type { WholePage, WholePageLook } from '#tests/client/app/fakes/whole-page';
import { viewState } from '#source/client/app/view-state';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/window-presses';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { discoveryFamilyWith, discoveryOf } from '#tests/support/discovery-family';
import { storyFamily, storyFamilyWith } from '#tests/support/story-family';

const discoveries = [
  discoveryOf(DiscoveryTopic.WORK),
  discoveryOf(DiscoveryTopic.SLAVERY, {
    account: 'Written names',
    documentIds: ['list', 'other-list'],
  }),
];
const toldCases = [DiscoveryTopic.CRIME, DiscoveryTopic.DISPUTE, DiscoveryTopic.WORK].map((topic) =>
  discoveryOf(topic, { documentIds: ['list'] }),
);

function openDiscoveries(told = discoveries): WholePage {
  const page = openStories({ family: discoveryFamilyWith({ discoveries: told }) });
  pressTab('discoveries');
  return page;
}

function openStories(look: WholePageLook = {}): WholePage {
  const page = openWholePage({ family: storyFamily, ...look });
  chooseMenuItem('stories');
  return page;
}

function pressTab(stories: string): void {
  controlLike({ data: { stories }, inside: 'stories-tabs' }).fire('click');
}

function tabValues(): ReadonlyArray<string | undefined> {
  return controlsLike({ inside: 'stories-tabs', role: 'button' }).map(
    ({ dataset }) => dataset.stories,
  );
}

function pressedTabs(): ReadonlyArray<string | undefined> {
  return controlsLike({ inside: 'stories-tabs', role: 'button' }).flatMap((button) =>
    button.getAttribute('aria-pressed') === 'true' ? [button.dataset.stories] : [],
  );
}

test('opens on the first branch and changes to another one', () => {
  const { history } = openStories();
  pressTab('branches');
  expect(pressedTabs()).toContain('lago');
  expect(controlOf('stories-body').textContent).toContain('Abel Lago');
  pressTab('vale');
  expect(pressedTabs()).toContain('vale');
  expect(controlOf('stories-body').textContent).not.toContain('Abel Lago');
  expect(history.address.search).toContain('stories=vale');
});

test('opens on the best stories and leaves the branches one press away', () => {
  const { history } = openStories({ family: discoveryFamilyWith({ discoveries: toldCases }) });
  expect(pressedTabs()).toStrictEqual(['']);
  expect(tabValues()).toStrictEqual(['', 'branches', 'discoveries']);
  expect(controlOf('stories-body').textContent).toContain('About crime');
  expect(history.address.search).toMatch(/stories$/u);
  pressTab('branches');
  expect(pressedTabs()).toStrictEqual(['branches', 'lago']);
  expect(history.address.search).toContain('stories=branches');
  pressTab('');
  expect(pressedTabs()).toStrictEqual(['']);
});

test('opens on the branches of a family without any whole story', () => {
  const people = storyFamilyWith({ founder: { places: [] } }).people.slice(0, 1);
  openStories({
    family: { ...storyFamily, branches: [], documents: [], people, startPersonId: 'founder' },
  });
  expect(tabValues()).toStrictEqual(['branches', 'discoveries']);
});

test('opens the discoveries on the records and changes to another topic', () => {
  const { history } = openDiscoveries();
  expect(controlOf('stories-body').textContent).toContain('Abel Lago, 89 anos');
  expect(history.address.search).toContain('stories=discoveries');
  pressTab('discoveries,work');
  expect(controlOf('stories-body').textContent).toContain('About work');
  expect(history.address.search).toContain('stories=discoveries,work');
});

test('shows the written names and each document by its year', () => {
  openDiscoveries();
  pressTab('discoveries,slavery');
  expect(controlOf('stories-body').textContent).toContain('Written names');
  const links = controlsLike({ data: { document: anyValue }, inside: 'stories-body' });
  expect(links.map(({ textContent }) => textContent)).toStrictEqual(['1820', '1825']);
});

test('has no topic without content', () => {
  openDiscoveries([]);
  const values = tabValues();
  expect(values).toContain('discoveries,cases');
  expect(values).not.toContain('discoveries,slavery');
  const { history } = openWholePage({
    family: discoveryFamilyWith({ discoveries: [] }),
    search: '?discoveries=slavery',
  });
  expect(history.address.search).not.toContain('slavery');
});

test('opens the discoveries from their old address', () => {
  const { history } = openWholePage({
    family: discoveryFamilyWith({ discoveries }),
    search: '?view=canopy&discoveries=work',
  });
  expect(controlOf('stories-body').textContent).toContain('About work');
  expect(history.address.search).toBe('?view=canopy&stories=discoveries,work');
});

test.each([
  ['a branch', openStories, 'traveler', ['branches']],
  ['a discovery', openDiscoveries, 'founder', ['discoveries,cases']],
] as const)('opens a person from %s', (_name, open, id, tabs) => {
  open();
  for (const tab of tabs) {
    pressTab(tab);
  }
  controlOf('stories-body').click();
  expect(controlOf('stories-modal').hidden).toBe(false);
  controlLike({ data: { goToPerson: id }, inside: 'stories-body' }).fire('click');
  expect(controlOf('stories-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe(id);
});

test('closes like the other windows', () => {
  openStories();
  expect(closingPresses('stories-modal')).toStrictEqual([true, true, true]);
});
