import type { Family } from '#source/client/family/family-types';
import { iconHtml } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { pageJson } from '#source/client/page/page-json';
import { pageValues } from '#source/client/page/page-values';
import { withWindows } from '#source/client/page/window-html';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingTextError } from '#source/errors/missing-text-error';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { SuggestionAction } from '#source/infrastructure/wire-format';

const ATTRIBUTE_PATTERN = /="?\{(?<key>[\w.-]+)\}"?/gu;
const MARKUP_PATTERN = /\{markup\.(?<name>[\w-]+)\}/gu;
const PAGE_ATTRIBUTE_PATTERN = /\sdata-page-(?=[\w-]+=)/gu;
const PAGE_PREFIX = 'page.';
const TEXT_PATTERN = /\{(?<key>(?:family|icon|page|wire)\.[\w-]+)\}/gu;

export function pageHtml(
  template: string,
  markup: ReadonlyMap<string, string>,
  family: Family,
): string {
  const values = markupTexts(family);
  const valueOf = (key: string): string => {
    const value = values.get(key);
    if (value == null) {
      throw new MissingTextError(key);
    }
    return value;
  };
  const html = template.replaceAll(
    MARKUP_PATTERN,
    (match, name: string) => markup.get(name) ?? match,
  );
  return withWindows(html)
    .replaceAll(PAGE_ATTRIBUTE_PATTERN, ' ')
    .replaceAll(ATTRIBUTE_PATTERN, (match, key: string) => `="${escapedHtml(valueOf(key))}"`)
    .replaceAll(TEXT_PATTERN, (match, key: string) => valueOf(key));
}

function markupTexts(family: Family): ReadonlyMap<string, string> {
  const texts = Object.entries(pageCopy).map(([key, text]): readonly [string, string] => [
    `${PAGE_PREFIX}${key}`,
    typeof text === 'string' ? text : text(pageValues),
  ]);
  return new Map([
    ...texts,
    ['family.access', family.isGuest === true ? AccessProfile.GUEST : AccessProfile.FAMILY],
    ['family.brandLabel', family.brandLabel],
    ['family.data', pageJson(family)],
    ['family.description', family.description],
    ['family.reviewerName', family.reviewerName],
    ['family.updateText', family.updateText],
    ['icon.back', iconHtml('back')],
    ['icon.close', iconHtml('close')],
    ['wire.adjust', SuggestionAction.ADJUST],
    ['wire.approve', SuggestionAction.APPROVE],
    ['wire.discard', SuggestionAction.DISCARD],
  ]);
}
