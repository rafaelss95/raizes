import type { Branch, Family } from '#source/client/family/family-types';
import { optionsHtml } from '#source/client/controls/multiselect-markup';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { firmestFirst } from '#source/client/family/path-level';
import { iconHtml } from '#source/client/icons/icon';
import { crossIconsIn } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { pageJson } from '#source/client/page/page-json';
import { withWindows } from '#source/client/page/window-html';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { Country } from '#source/client/texts/origin-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { flagPicture } from '#source/client/tree/card-flag';
import { MissingTextError } from '#source/errors/missing-text-error';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  MAXIMUM_ATTACHMENT_COUNT,
  MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
} from '#source/infrastructure/attachment-limits';
import { SuggestionAction } from '#source/infrastructure/wire-format';

const ATTRIBUTE_PATTERN = /="?\{(?<key>[\w.-]+)\}"?/gu;
const BRANCH_SEPARATOR = ' / ';
const collator = new Intl.Collator('pt-BR');
const exampleOrigin = { country: Country.BRAZIL, isProbable: false, state: 'MG' } as const;
const MARKUP_PATTERN = /\{markup\.(?<name>[\w-]+)\}/gu;
const PAGE_ATTRIBUTE_PATTERN = /\sdata-page-(?=[\w-]+=)/gu;
const PAGE_PREFIX = 'page.';
const TEXT_PATTERN = /\{(?<key>(?:family|icon|page|wire)\.[\w-]+)\}/gu;

export function pageHtml(
  template: string,
  markup: ReadonlyMap<string, string>,
  family: Family,
): string {
  const values = pageValues(family);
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
    .replaceAll(TEXT_PATTERN, (match, key: string) =>
      key.startsWith(PAGE_PREFIX) ? crossIconsIn(valueOf(key)) : valueOf(key),
    );
}

function branchNames(branches: ReadonlyArray<Branch>, side: FamilySide): string {
  const names = branches.flatMap((branch) => (branch.side === side ? [branch.name] : []));
  return escapedHtml(names.join(BRANCH_SEPARATOR));
}

function confirmationOptionsHtml(): string {
  const options = firmestFirst.map((level) => ({
    text: confidenceTexts.shortLevels[level],
    value: level,
  }));
  return optionsHtml(options);
}

function pageValues(family: Family): ReadonlyMap<string, string> {
  const { branches } = family;
  const values = {
    dimensionCount: 3,
    exampleDeathYear: 1980,
    exampleYear: 1915,
    maximumFileCount: MAXIMUM_ATTACHMENT_COUNT,
    maximumMegabyteCount: MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
  };
  const texts = Object.entries(pageCopy).map(([key, text]): readonly [string, string] => [
    `${PAGE_PREFIX}${key}`,
    typeof text === 'string' ? text : text(values),
  ]);
  const sorted = branches.toSorted((one, other) => collator.compare(one.name, other.name));
  return new Map([
    ...texts,
    ['family.access', family.isGuest === true ? AccessProfile.GUEST : AccessProfile.FAMILY],
    ['family.brandLabel', family.brandLabel],
    [
      'family.branchOptions',
      optionsHtml(sorted.map(({ id, name }) => ({ text: name, value: id }))),
    ],
    [
      'family.branchTooltips',
      branches.map(({ explanation, name }) => `<li><b>${name}:</b> ${explanation}</li>`).join(''),
    ],
    ['family.confirmationOptions', confirmationOptionsHtml()],
    ['family.data', pageJson(family)],
    ['family.description', family.description],
    ['family.exampleFlag', flagPicture(exampleOrigin)],
    ['family.exampleState', exampleOrigin.state],
    ['family.fatherBranches', branchNames(branches, FamilySide.FATHER)],
    [
      'family.hasIndexedPeople',
      String(family.people.some((person) => person.proof === Proof.INDEXED)),
    ],
    ['family.motherBranches', branchNames(branches, FamilySide.MOTHER)],
    ['family.reviewerName', family.reviewerName],
    ['family.updateText', family.updateText],
    ['icon.back', iconHtml('back')],
    ['icon.close', iconHtml('close')],
    ['wire.adjust', SuggestionAction.ADJUST],
    ['wire.approve', SuggestionAction.APPROVE],
    ['wire.discard', SuggestionAction.DISCARD],
  ]);
}
