import { expect, test } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { viewState } from '#source/client/app/view-state';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/dialog-presses';
import { discoveryFamilyWith, discoveryOf } from '#tests/support/discovery-family';

const discoveries = [
  discoveryOf(DiscoveryTopic.WORK),
  discoveryOf(DiscoveryTopic.SLAVERY, {
    account: 'Written names',
    documentIds: ['list', 'other-list'],
  }),
];

function openDiscoveries(told = discoveries): WholePage {
  const page = openWholePage({ family: discoveryFamilyWith({ discoveries: told }) });
  controlMatching('[data-element="menu"] [data-opens="discoveries"]').fire('click');
  return page;
}

function pressTab(tab: string): void {
  controlMatching(`[data-element="discoveries-tabs"] [data-discovery-tab="${tab}"]`).fire('click');
}

test('opens on the records and changes to another tab', () => {
  const { history } = openDiscoveries();
  expect(controlOf('discoveries-body').textContent).toContain('Abel Lago, 89 anos');
  pressTab('work');
  expect(controlOf('discoveries-body').textContent).toContain('About work');
  expect(history.address.search).toContain('discoveries=work');
});

test('shows the written names and each document by its year', () => {
  openDiscoveries();
  pressTab('slavery');
  expect(controlOf('discoveries-body').textContent).toContain('Written names');
  const links = controlsMatching('[data-element="discoveries-body"] [data-document]');
  expect(links.map(({ textContent }) => textContent)).toStrictEqual(['1820', '1825']);
});

test('has no tab without content', () => {
  openDiscoveries([]);
  const tabs = controlsMatching('[data-element="discoveries-tabs"] button');
  expect(tabs.map(({ dataset }) => dataset.discoveryTab)).toStrictEqual([
    'records',
    'cases',
    'work',
  ]);
  const { history } = openWholePage({
    family: discoveryFamilyWith({ discoveries: [] }),
    search: '?discoveries=slavery',
  });
  expect(history.address.search).not.toContain('slavery');
});

test('opens a person from a card', () => {
  openDiscoveries();
  pressTab('cases');
  controlMatching('[data-element="discoveries-body"] [data-go-to-person="founder"]').fire('click');
  expect(controlOf('discoveries-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('founder');
});

test('closes like the other windows', () => {
  openDiscoveries();
  expect(closingPresses('discoveries-modal')).toStrictEqual([true, true, true]);
});
