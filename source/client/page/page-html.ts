import type {
  Branch,
  Family,
  Hypothesis,
  SourceGroup,
  SourceLink,
} from '#source/client/family/family-types';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingTextError } from '#source/errors/missing-text-error';
import {
  MAXIMUM_ATTACHMENT_COUNT,
  MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
} from '#source/infrastructure/attachment-limits';
import { SuggestionAction } from '#source/infrastructure/wire-format';

const ATTRIBUTE_PATTERN = /="?\{(?<key>[\w.-]+)\}"?/gu;
const BRANCH_SEPARATOR = ' / ';
const collator = new Intl.Collator('pt-BR');
const MARKUP_PATTERN = /\{markup\.(?<name>[\w-]+)\}/gu;
const PAGE_ATTRIBUTE_PATTERN = /\sdata-page-(?=[\w-]+=)/gu;
const TEXT_PATTERN = /\{(?<key>(?:family|page|wire)\.[\w-]+)\}/gu;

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
  return template
    .replaceAll(MARKUP_PATTERN, (match, name: string) => markup.get(name) ?? match)
    .replaceAll(PAGE_ATTRIBUTE_PATTERN, ' ')
    .replaceAll(ATTRIBUTE_PATTERN, (match, key: string) => `="${escapedHtml(valueOf(key))}"`)
    .replaceAll(TEXT_PATTERN, (match, key: string) => valueOf(key));
}

function branchNames(branches: ReadonlyArray<Branch>, side: FamilySide): string {
  const names = branches.flatMap((branch) => (branch.side === side ? [branch.name] : []));
  return escapedHtml(names.join(BRANCH_SEPARATOR));
}

function branchOptionHtml({ id, name }: Branch): string {
  return `<div aria-selected="true" class="multiselect-option" data-branch="${id}" role="option" tabindex="-1"><span>${name}</span><span aria-hidden="true" class="multiselect-check">✓</span></div>`;
}

function hypothesisHtml({ badge, bodyHtml, branch, id, isClue, title }: Hypothesis): string {
  const badgeClass = isClue ? 'badge warning' : 'badge';
  return `<div class="row" data-hypothesis-id="${id}"><div class="lead">${branch}</div><div><div class="row-title">${title}<span class="badge-corner"><span class="${badgeClass}">${badge}</span></span></div>${bodyHtml}</div></div>`;
}

function pageValues(family: Family): ReadonlyMap<string, string> {
  const { branches, hypotheses, sourceGroups, sourceLinks } = family;
  const values = {
    dimensionCount: 3,
    exampleYear: 1915,
    indexedYear: family.indexedRecordYear,
    maximumFileCount: MAXIMUM_ATTACHMENT_COUNT,
    maximumMegabyteCount: MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
  };
  const texts = Object.entries(pageCopy).map(([key, text]): readonly [string, string] => [
    `page.${key}`,
    typeof text === 'string' ? text : text(values),
  ]);
  const sorted = branches.toSorted((one, other) => collator.compare(one.name, other.name));
  return new Map([
    ...texts,
    ['family.brandLabel', family.brandLabel],
    ['family.branchOptions', sorted.map((branch) => branchOptionHtml(branch)).join('')],
    [
      'family.branchTooltips',
      branches.map(({ explanation, name }) => `<li><b>${name}:</b> ${explanation}</li>`).join(''),
    ],
    ['family.data', JSON.stringify(family).replaceAll('<', String.raw`\u003c`)],
    ['family.description', family.description],
    ['family.fatherBranches', branchNames(branches, FamilySide.FATHER)],
    [
      'family.hasIndexedPeople',
      String(family.people.some((person) => person.proof === Proof.INDEXED)),
    ],
    ['family.hypotheses', hypotheses.map((hypothesis) => hypothesisHtml(hypothesis)).join('')],
    ['family.motherBranches', branchNames(branches, FamilySide.MOTHER)],
    ['family.reviewerName', family.reviewerName],
    ['family.sourceGroups', sourceGroups.map((group) => sourceGroupHtml(group)).join('')],
    ['family.sourceLinks', sourceLinks.map((link) => sourceLinkHtml(link)).join('')],
    ['family.updateText', family.updateText],
    ['wire.adjust', SuggestionAction.ADJUST],
    ['wire.approve', SuggestionAction.APPROVE],
    ['wire.discard', SuggestionAction.DISCARD],
  ]);
}

function sourceGroupHtml({ items, title }: SourceGroup): string {
  const rows = items.map(({ detail, text }) => {
    const note = detail == null ? '' : `<small>${detail}</small>`;
    return `<li>${text}${note}</li>`;
  });
  return `<h3>${title}</h3><ul>${rows.join('')}</ul>`;
}

function sourceLinkHtml({ address, site, title }: SourceLink): string {
  return `<a class="source-link" href="${escapedHtml(address)}" rel="noopener" target="_blank">${escapedHtml(title)}<span class="site">${escapedHtml(site)}</span></a>`;
}
