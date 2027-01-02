import type { Family } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { pageJson } from '#source/client/page/page-json';
import { pageValues } from '#source/client/page/page-values';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingTextError } from '#source/errors/missing-text-error';
import { AccessProfile } from '#source/infrastructure/access-profile';

const ATTRIBUTE_PATTERN = /="?\{(?<key>[\w.-]+)\}"?/gu;
const BODY_MARK = '{page.body}';
const PAGE_PREFIX = 'page.';
const TEXT_PATTERN = /\{(?<key>(?:family|page)\.[\w-]+)\}/gu;

export function pageHtml(template: string, body: string, family: Family): string {
  const values = markupTexts(family);
  const valueOf = (key: string): string => {
    const value = values.get(key);
    if (value == null) {
      throw new MissingTextError(key);
    }
    return value;
  };
  return template
    .split(BODY_MARK)
    .map((part) =>
      part
        .replaceAll(ATTRIBUTE_PATTERN, (match, key: string) => `="${escapedHtml(valueOf(key))}"`)
        .replaceAll(TEXT_PATTERN, (match, key: string) => valueOf(key)),
    )
    .join(body);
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
  ]);
}
