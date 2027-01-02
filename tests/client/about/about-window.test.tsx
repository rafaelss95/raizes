import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { startAbout } from '#source/client/about/about-window';
import { otherSites, otherSiteSources } from '#source/client/about/other-sites';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { firmestFirst } from '#source/client/family/path-level';
import { aboutTexts } from '#source/client/texts/about-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const { better, checked, different, here, there } = aboutTexts;

function sidesOf(title: string): ReadonlyArray<string> {
  const point = screen.getByRole('article', { name: title });
  return within(point)
    .getAllByRole('term')
    .map(({ textContent }) => textContent);
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  await settled(startAbout);
  await settled(() => pageAction('openAbout')());
});

afterEach(() => settled(() => closeWindow(WindowName.ABOUT)));

test('tells each side of every point, and starts with who does it better', () => {
  for (const { title } of different.points(otherSites)) {
    expect(sidesOf(title)).toStrictEqual([here, there]);
  }
  for (const { title } of better.points(otherSites)) {
    expect(sidesOf(title)).toStrictEqual([there, here]);
  }
});

test('explains each level with the same words as the person panel', () => {
  const told = screen.getAllByTestId('level-list-item').map(({ textContent }) => textContent);
  expect(told).toStrictEqual(
    firmestFirst.map((level) => `${confidenceTexts.levels[level]}${levelTexts.meanings[level]}`),
  );
});

test('says when the other sites were checked, and links to each one on its own line', () => {
  expect(screen.getByText(checked(otherSites))).toBeVisible();
  const lines = screen.getAllByRole('listitem').slice(-otherSiteSources.length);
  expect(lines.map((line) => within(line).getByRole('link').getAttribute('href'))).toStrictEqual(
    otherSiteSources.map(({ address }) => address),
  );
});
