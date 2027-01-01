import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { DiscoverySection } from '#source/client/discoveries/discovery-sections';
import { personAddress } from '#source/client/app/page-address';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { discoveryTabs, DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { family, personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

export function discoveriesHtml(tab: DiscoveryTab): string {
  const sections = discoverySections(tab);
  switch (tab) {
    case DiscoveryTab.CASES:
    case DiscoveryTab.RECORDS:
      return sectionsHtml(sections);
    case DiscoveryTab.SLAVERY:
      return housesHtml(sections.flatMap(({ cards }) => cards));
    case DiscoveryTab.WORK:
      return sectionsHtml(sections);
  }
}

export function discoveryTabsHtml(chosen: DiscoveryTab): string {
  const tabs = shownTabs().map(
    (tab) =>
      `<button class="suggestion-tab" type="button" data-discovery-tab="${tab}" aria-pressed="${tab === chosen}">${discoveriesTexts.tabs[tab]}</button>`,
  );
  return `<div class="suggestion-tabs" role="group" aria-label="${discoveriesTexts.tabsLabel}">${tabs.join('')}</div>`;
}

export function shownTab(wanted: string): DiscoveryTab {
  const tabs = shownTabs();
  const [first = DiscoveryTab.CASES] = tabs;
  return new Map<string, DiscoveryTab>(tabs.map((tab) => [tab, tab])).get(wanted) ?? first;
}

function shownTabs(): ReadonlyArray<DiscoveryTab> {
  return discoveryTabs.filter((tab) => discoverySections(tab).length > 0);
}

function cardHtml(card: DiscoveryCard): string {
  const { label, text, title } = card;
  const html = [
    label.length === 0 ? '' : `<em class="memory-lead">${escapedHtml(label)}</em>`,
    `<b class="memory-title">${escapedHtml(title)}</b>`,
    text.length === 0
      ? ''
      : `<small class="discovery-text memory-detail">${escapedHtml(text)}</small>`,
    warningsHtml(card),
    linksHtml(card),
  ];
  return `<article class="discovery memory">${html.join('')}</article>`;
}

function documentLinksHtml(ids: ReadonlyArray<string>): string {
  const documents = family().documents.filter(({ id }) => ids.includes(id));
  const { documentLabel, documentsLabel } = discoveriesTexts;
  const isSingle = documents.length === 1;
  const hasOwnYears = new Set(documents.map(({ year }) => year)).size === documents.length;
  const links = documents
    .toSorted((one, other) => one.year.localeCompare(other.year))
    .map(
      ({ id, title, year }) =>
        `<button type="button" class="discovery-link" data-document="${escapedHtml(id)}" aria-label="${escapedHtml(title)}">${isSingle ? documentLabel : escapedHtml(hasOwnYears ? year : title)}</button>`,
    );
  return linkRowHtml(isSingle ? '' : documentsLabel, links);
}

function houseHtml(card: DiscoveryCard): string {
  const { account, label, text, title } = card;
  const paragraphs = account.split('\n').map((part) => `<p>${escapedHtml(part)}</p>`);
  return `<section class="story"><h3>${escapedHtml(title)}</h3><p class="story-route">${escapedHtml(label)}</p>${warningsHtml(card)}<p class="story-summary">${escapedHtml(text)}</p>${paragraphs.join('')}${linksHtml(card)}</section>`;
}

function housesHtml(cards: ReadonlyArray<DiscoveryCard>): string {
  const html = cards.map((card) => (card.account.length === 0 ? cardHtml(card) : houseHtml(card)));
  return `<p class="discovery-introduction">${discoveriesTexts.slaveryIntroduction}</p><div class="discovery-houses">${html.join('')}</div>`;
}

function linkRowHtml(label: string, links: ReadonlyArray<string>): string {
  const labelHtml = label.length === 0 ? '' : `<span>${label}</span>`;
  return links.length === 0
    ? ''
    : `<div class="discovery-links">${labelHtml}${links.join('')}</div>`;
}

function linksHtml({ documentIds, personIds }: DiscoveryCard): string {
  return `${documentLinksHtml(documentIds)}${personLinksHtml(personIds)}`;
}

function personLinksHtml(ids: ReadonlyArray<string>): string {
  const { peopleLabel, personLabel } = discoveriesTexts;
  const isSingle = ids.length === 1;
  const links = ids.map((id) => {
    const { name } = personOf(id);
    return `<a class="discovery-link" href="${escapedHtml(personAddress(id))}" data-go-to-person="${escapedHtml(id)}">${isSingle ? personLabel : escapedHtml(name)}</a>`;
  });
  return linkRowHtml(isSingle ? '' : peopleLabel, links);
}

function sectionHtml({ cards, title }: DiscoverySection): string {
  const html = cards.map((card) => cardHtml(card));
  return `<section class="month"><h3 class="month-title">${escapedHtml(title)}</h3><div class="memories">${html.join('')}</div></section>`;
}

function sectionsHtml(sections: ReadonlyArray<DiscoverySection>): string {
  return sections.map((section) => sectionHtml(section)).join('');
}

function warningsHtml({ warnings }: DiscoveryCard): string {
  return warnings
    .map((warning) => `<span class="date-trust">${escapedHtml(warning)}</span>`)
    .join('');
}
