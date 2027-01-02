import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { TableLevel } from '#source/client/texts/level-texts';
import { AboutTab } from '#source/client/about/about-tabs';
import { startAbout } from '#source/client/about/about-window';
import { comparedSites, otherSites, otherSiteSources } from '#source/client/about/other-sites';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { LinkLevel } from '#source/client/family/link-level';
import { aboutTexts } from '#source/client/texts/about-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { comparedRows } from '#source/client/texts/site-comparison-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const { best, checked, evidenceTitle, levelsTitle, outOfTree, sitesTitle } = aboutTexts;

async function openTab(tab: AboutTab): Promise<void> {
  const name = aboutTexts.tabs[tab];
  await settled(() => screen.getByRole('button', { name }).click());
}

function rowsOf(table: string): ReadonlyArray<ReadonlyArray<string>> {
  return within(screen.getByRole('table', { name: table }))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      [within(row).queryAllByRole('rowheader'), within(row).queryAllByRole('cell')]
        .flat()
        .map(({ textContent }) => textContent),
    );
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  await settled(startAbout);
  await settled(() => pageAction('openAbout')());
});

afterEach(() => settled(() => closeWindow(WindowName.ABOUT)));

test('explains each level, from the surest to the least sure', () => {
  const { certainty, names } = levelTexts;
  expect(rowsOf(levelsTitle)).toStrictEqual([
    [names.document, certainty.document],
    [names['very-probable'], certainty['very-probable']],
    [names.probable, certainty.probable],
  ]);
});

test('tells the level of each kind of evidence, and that a name alone is not enough', () => {
  const { evidence, names } = levelTexts;
  const titles = new Map<TableLevel | null, string>([
    [LinkLevel.DOCUMENT, names.document],
    [LinkLevel.PROBABLE, names.probable],
    [LinkLevel.VERY_PROBABLE, names['very-probable']],
    [null, outOfTree],
  ]);
  expect(rowsOf(evidenceTitle)).toStrictEqual(
    evidence.map(({ level, text }) => [titles.get(level), text]),
  );
  expect(evidence.at(-1)?.level).toBeNull();
});

test('compares the three sites in every row, and says aloud which one is better', async () => {
  await openTab(AboutTab.SITES);
  expect(openWindows().get(WindowName.ABOUT)).toBe(AboutTab.SITES);
  const rows = comparedRows(otherSites);
  const spokenNote = ` (${best})`;
  const shown = rowsOf(sitesTitle);
  expect(shown.map((texts) => texts.map((text) => text.replace(spokenNote, '')))).toStrictEqual(
    rows.flatMap(({ cells, title }) => [[title], comparedSites.map((site) => cells[site])]),
  );
  expect(shown.flat().filter((text) => text.endsWith(spokenNote))).toStrictEqual(
    rows.flatMap(({ cells, winners }) => winners.map((site) => `${cells[site]}${spokenNote}`)),
  );
});

test('says when the other sites were checked, and links to each one on its own line', async () => {
  await openTab(AboutTab.SITES);
  expect(screen.getByText(checked(otherSites))).toBeVisible();
  const lines = screen.getAllByRole('listitem').slice(-otherSiteSources.length);
  expect(lines.map((line) => within(line).getByRole('link').getAttribute('href'))).toStrictEqual(
    otherSiteSources.map(({ address }) => address),
  );
});
