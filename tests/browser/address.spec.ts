import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { pageCopy } from '#source/client/texts/page-texts';
import { openScreen } from '#tests/screens/screen-visit';
import { VisitorRole } from '#tests/screens/visitor-role';

const menuWindows = [
  ['Livro', 'book'],
  ['Histórias', 'stories'],
  ['Origens', 'origins'],
  ['Datas', 'dates'],
  ['Glossário', 'glossary'],
  ['Exportar', 'export'],
  ['Pessoas', 'people'],
  ['Acervo', 'archive'],
  ['Dúvidas', 'questions'],
  ['Progresso', 'progress'],
  [pageCopy.recollection, 'recollection'],
  [pageCopy.viewAs, 'view-as'],
  ['Aparência', 'appearance'],
  [pageCopy.about, 'about'],
] as const;
const views = [
  ['Família', 'family'],
  ['Gerações', 'generations'],
  ['Leque', 'fan'],
  ['Linhas', 'lines'],
  ['Mapa', 'map'],
  ['3D', '3d'],
] as const;

for (const [label, name] of menuWindows) {
  test(`goes back from ${name} with the back button`, async ({ page }) => {
    await openScreen(page, '');
    await page.getByRole('button', { exact: true, name: 'Menu' }).click();
    await page.getByRole('button', { exact: true, name: label }).click();
    await expect(page).toHaveURL(hasKey(name));
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).not.toHaveURL(hasKey(name));
    await page.goForward();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page).toHaveURL(hasKey(name));
  });
}

for (const [label, name] of views) {
  test(`keeps the view ${name} in the address`, async ({ page }) => {
    await openScreen(page, '');
    await button(page, label).click();
    await expect(page).toHaveURL(hasValue('view', name));
    await page.reload();
    await expect(button(page, label)).toHaveAttribute('aria-pressed', 'true');
    await page.goBack();
    await expect(button(page, 'Copa')).toHaveAttribute('aria-pressed', 'true');
  });
}

test('takes the name of a closed window out of the address', async ({ page }) => {
  await openScreen(page, '?stories=branches');
  await page.getByRole('dialog').getByRole('button', { exact: true, name: 'Fechar' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).not.toHaveURL(hasKey('stories'));
});

test('takes out of the address what it does not know', async ({ page }) => {
  await openScreen(page, '?view=nothing&document=doc-99&person=nobody&stories=nowhere');
  await expect(page).toHaveURL(hasValue('view', 'canopy'));
  for (const key of ['document', 'person', 'stories']) {
    await expect(page).not.toHaveURL(hasKey(key));
  }
});

test('sends an unknown path to the home page', async ({ page }) => {
  await openScreen(page, 'nowhere');
  await expect(page).toHaveURL(({ pathname }) => pathname === '/');
  await expect(button(page, 'Copa')).toHaveAttribute('aria-pressed', 'true');
});

test('opens two windows from one address and closes the top one first', async ({ page }) => {
  await openScreen(page, '?archive&document=doc-01');
  await expect(page.getByRole('dialog', { name: /^Batismo/u })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /^Batismo/u })).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Acervo' })).toBeVisible();
});

test('keeps the windows of the administrator away from the family', async ({ page }) => {
  await openScreen(page, '?access', { role: VisitorRole.FAMILY });
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).not.toHaveURL(hasKey('access'));
});

function button(page: Page, name: string): ReturnType<Page['getByRole']> {
  return page.getByRole('button', { exact: true, name });
}

function hasKey(key: string): (address: URL) => boolean {
  return ({ searchParams }) => searchParams.has(key);
}

function hasValue(key: string, value: string): (address: URL) => boolean {
  return ({ searchParams }) => searchParams.get(key) === value;
}
