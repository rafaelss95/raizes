import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { DiscoveryLink, DiscoveryLinkRow } from '#source/client/discoveries/discovery-links';
import type { DiscoverySection } from '#source/client/discoveries/discovery-sections';
import type { ListSection } from '#source/client/windows/growing-list';
import { personAddress } from '#source/client/app/page-address';
import { bestDiscoveries, subjectKinship } from '#source/client/discoveries/best-discoveries';
import { DiscoveryLinkKind, discoveryLinkRows } from '#source/client/discoveries/discovery-links';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { discoveryTabs, DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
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

function linkHtml({ id, kind, text, title }: DiscoveryLink): string {
  const shownId = escapedHtml(id);
  switch (kind) {
    case DiscoveryLinkKind.DOCUMENT:
      return `<button aria-label="${escapedHtml(title)}" class="discovery-link" data-document="${shownId}" type="button">${escapedHtml(text)}</button>`;
    case DiscoveryLinkKind.PERSON:
      return `<a class="discovery-link" href="${escapedHtml(personAddress(id))}" data-go-to-person="${shownId}">${escapedHtml(text)}</a>`;
  }
}

function linkRowHtml({ label, links }: DiscoveryLinkRow): string {
  const labelHtml = label.length === 0 ? '' : `<span class="discovery-links-label">${label}</span>`;
  return `${labelHtml}<div class="discovery-links-list">${links.map((link) => linkHtml(link)).join('')}</div>`;
}

function linksHtml(card: DiscoveryCard): string {
  const rows = discoveryLinkRows(card).map((row) => linkRowHtml(row));
  return rows.length === 0 ? '' : `<div class="discovery-links">${rows.join('')}</div>`;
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
