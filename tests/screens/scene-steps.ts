import type { Locator, Page } from '@playwright/test';

export enum NamedRole {
  BUTTON = 'button',
  COMBOBOX = 'combobox',
  LINK = 'link',
  SEARCHBOX = 'searchbox',
}

export function holding(name: RegExp | string): Step {
  return async (page) => {
    await named(page, NamedRole.BUTTON, name).click({ button: 'right' });
  };
}

export function pressing(name: RegExp | string, role = NamedRole.BUTTON): Step {
  return async (page) => {
    await named(page, role, name).click();
  };
}

export function seeing(name: RegExp | string, role = NamedRole.BUTTON): Step {
  return async (page) => {
    await named(page, role, name).waitFor();
  };
}

export function touching(text: RegExp | string): Step {
  return async (page) => {
    await page.getByText(text, { exact: true }).last().click();
  };
}

export function typing(key: string): Step {
  return async (page) => {
    await page.keyboard.press(key);
  };
}

export function writing(name: RegExp | string, text: string, role = NamedRole.SEARCHBOX): Step {
  return async (page) => {
    await named(page, role, name).fill(text);
  };
}

export function pressable(page: Page, name: RegExp | string): Locator {
  const list = page.getByRole(NamedRole.COMBOBOX, { exact: true, name });
  return page.getByRole(NamedRole.BUTTON, { exact: true, name }).or(list).last();
}

function named(page: Page, role: NamedRole, name: RegExp | string): Locator {
  const isButton = role === NamedRole.BUTTON;
  return isButton ? pressable(page, name) : page.getByRole(role, { exact: true, name }).last();
}

export const reopeningFilters = [pressing('Fechar'), pressing(/^Filtros/u)] as const;

export type Step = (page: Page) => Promise<void>;
