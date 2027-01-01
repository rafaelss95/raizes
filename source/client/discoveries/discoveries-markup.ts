import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { DiscoverySection } from '#source/client/discoveries/discovery-sections';
import type { ListSection } from '#source/client/windows/growing-list';
import { personAddress } from '#source/client/app/page-address';
import { bestDiscoveries, subjectKinship } from '#source/client/discoveries/best-discoveries';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { discoveryTabs, DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { family, personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { discoveriesValue } from '#source/client/stories/stories-tabs';
import { topicsHtml } from '#source/client/stories/topics';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { plainSection } from '#source/client/windows/growing-list';

const CARDS_START = '<div class="discoveries" data-rows>';

export function bestList(): ReadonlyArray<ListSection> {
  const cards = bestDiscoveries();
  return cards.length === 0
    ? []
    : [
        {
          closing: '</div>',
          opening: '<div class="best-discoveries discoveries" data-rows>',
          rows: cards.map((card) => (): string => cardHtml(card, subjectKinship(card))),
        },
      ];
}

export function discoveryList(tab: DiscoveryTab): ReadonlyArray<ListSection> {
  const sections = discoverySections(tab);
  switch (tab) {
    case DiscoveryTab.CASES:
    case DiscoveryTab.RECORDS:
      return sections.map((section) => listSection(section));
    case DiscoveryTab.SLAVERY:
      return [
        plainSection(
          `<p class="discovery-introduction">${discoveriesTexts.slaveryIntroduction}</p>`,
        ),
        {
          closing: '</div>',
          opening: CARDS_START,
          rows: rowsOf(sections.flatMap(({ cards }) => cards)),
        },
      ];
    case DiscoveryTab.WORK:
      return sections.map((section) => listSection(section));
  }
}

export function discoveryTopicsHtml(chosen: DiscoveryTab): string {
  const topics = shownTabs().map((tab) => ({
    isChosen: tab === chosen,
    name: discoveriesTexts.tabs[tab],
    value: discoveriesValue(tab),
  }));
  return topicsHtml(discoveriesTexts.tabsLabel, topics);
}

export function shownTab(wanted: string): DiscoveryTab {
  const tabs = shownTabs();
  const [first = DiscoveryTab.CASES] = tabs;
  return new Map<string, DiscoveryTab>(tabs.map((tab) => [tab, tab])).get(wanted) ?? first;
}

function shownTabs(): ReadonlyArray<DiscoveryTab> {
  return discoveryTabs.filter((tab) => discoverySections(tab).length > 0);
}

function cardHtml(card: DiscoveryCard, kinship: string | null = null): string {
  const { account, label, text, title } = card;
  const html = [
    label.length === 0 ? '' : `<p class="discovery-label">${escapedHtml(label)}</p>`,
    `<h4 class="discovery-title">${escapedHtml(title)}</h4>`,
    kinship == null ? '' : `<p class="discovery-label">${escapedHtml(kinship)}</p>`,
    text.length === 0 ? '' : `<p class="discovery-text">${escapedHtml(text)}</p>`,
    accountHtml(account),
    warningsHtml(card),
    linksHtml(card),
  ];
  return `<article class="discovery">${html.join('')}</article>`;
}

function accountHtml(account: string): string {
  return account.length === 0
    ? ''
    : account
        .split('\n')
        .map((part) => `<p class="discovery-account">${escapedHtml(part)}</p>`)
        .join('');
}

function rowsOf(cards: ReadonlyArray<DiscoveryCard>): ListSection['rows'] {
  return cards.map((card) => (): string => cardHtml(card));
}

function documentRow(ids: ReadonlyArray<string>): LinkRow {
  const documents = family().documents.filter(({ id }) => ids.includes(id));
  const { documentLabel, documentsLabel } = discoveriesTexts;
  const isSingle = documents.length === 1;
  const hasOwnYears = new Set(documents.map(({ year }) => year)).size === documents.length;
  const links = documents
    .toSorted((one, other) => one.year.localeCompare(other.year))
    .map(
      ({ id, title, year }) =>
        `<button aria-label="${escapedHtml(title)}" class="discovery-link" data-document="${escapedHtml(id)}" type="button">${isSingle ? documentLabel : escapedHtml(hasOwnYears ? year : title)}</button>`,
    );
  return { label: isSingle ? '' : documentsLabel, links };
}

function linkRowHtml({ label, links }: LinkRow): string {
  const labelHtml = label.length === 0 ? '' : `<span class="discovery-links-label">${label}</span>`;
  return links.length === 0
    ? ''
    : `${labelHtml}<div class="discovery-links-list">${links.join('')}</div>`;
}

function linksHtml({ documentIds, personIds }: DiscoveryCard): string {
  const rows = [documentRow(documentIds), personRow(personIds)];
  const unlabeled = rows.flatMap(({ label, links }) => (label.length === 0 ? links : []));
  const labeled = rows.filter(({ label }) => label.length > 0);
  const rowsHtmlParts = [{ label: '', links: unlabeled }, labeled]
    .flat()
    .map((row) => linkRowHtml(row));
  const rowsHtml = rowsHtmlParts.join('');
  return rowsHtml.length === 0 ? '' : `<div class="discovery-links">${rowsHtml}</div>`;
}

function personRow(ids: ReadonlyArray<string>): LinkRow {
  const { peopleLabel, personLabel } = discoveriesTexts;
  const isSingle = ids.length === 1;
  const links = ids.map((id) => {
    const { name } = personOf(id);
    return `<a class="discovery-link" href="${escapedHtml(personAddress(id))}" data-go-to-person="${escapedHtml(id)}">${isSingle ? personLabel : escapedHtml(name)}</a>`;
  });
  return { label: isSingle ? '' : peopleLabel, links };
}

function listSection({ cards, title }: DiscoverySection): ListSection {
  return {
    closing: '</div></section>',
    opening: `<section class="discovery-section"><h3 class="discovery-section-title">${escapedHtml(title)}</h3>${CARDS_START}`,
    rows: rowsOf(cards),
  };
}

function warningsHtml({ warnings }: DiscoveryCard): string {
  return warnings
    .map((warning) => `<p class="discovery-warning">${escapedHtml(warning)}</p>`)
    .join('');
}

type LinkRow = { label: string; links: ReadonlyArray<string> };
