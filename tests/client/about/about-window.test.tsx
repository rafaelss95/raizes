import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AboutTab } from '#source/client/about/about-tabs';
import { startAbout } from '#source/client/about/about-window';
import {
  comparedSites,
  otherSites,
  otherSiteSources,
  SiteAnswer,
} from '#source/client/about/other-sites';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { LinkLevel } from '#source/client/family/link-level';
import { aboutTexts } from '#source/client/texts/about-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { answerNames, comparedSubjects } from '#source/client/texts/site-comparison-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const { checked, levelsTitle, outOfTree, outOfTreeReason, sitesTitle } = aboutTexts;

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

test('names each level once, with its meaning and every evidence, and ends with what is left out', () => {
  const { certainty, evidences, names } = levelTexts;
  const levels = [LinkLevel.DOCUMENT, LinkLevel.VERY_PROBABLE, LinkLevel.PROBABLE] as const;
  expect(rowsOf(levelsTitle)).toStrictEqual([
    ...levels.map((level) => [names[level], [certainty[level], ...evidences[level]].join('')]),
    [outOfTree, outOfTreeReason],
  ]);
});

test('answers every subject for the three sites with a mark that is also said aloud', async () => {
  await openTab(AboutTab.SITES);
  expect(openWindows().get(WindowName.ABOUT)).toBe(AboutTab.SITES);
  expect(rowsOf(sitesTitle)).toStrictEqual(
    comparedSubjects.map(({ answers, title }) => [
      title,
      ...comparedSites.map((site) => answerNames[answers[site]]),
    ]),
  );
});

test('explains each subject that a site answers only in part', async () => {
  await openTab(AboutTab.SITES);
  const subjects = comparedSubjects.filter(({ answers }) =>
    Object.values<SiteAnswer>(answers).includes(SiteAnswer.PARTLY),
  );
  const reasons = aboutTexts.partly(otherSites);
  expect(reasons.map(({ title }) => title)).toStrictEqual(subjects.map(({ title }) => title));
  for (const { text } of reasons) {
    expect(screen.getByText(text)).toBeVisible();
  }
});

test('says when the other sites were checked, and links to each one on its own line', async () => {
  await openTab(AboutTab.SITES);
  expect(screen.getByText(checked(otherSites))).toBeVisible();
  const lines = screen.getAllByRole('listitem').slice(-otherSiteSources.length);
  expect(lines.map((line) => within(line).getByRole('link').getAttribute('href'))).toStrictEqual(
    otherSiteSources.map(({ address }) => address),
  );
});
