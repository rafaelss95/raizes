import type { Branch } from '#source/client/family/family-types';
import { hasBestDiscoveries } from '#source/client/discoveries/best-discoveries';
import { shownTab, shownTabs } from '#source/client/discoveries/discovery-topics';
import { family } from '#source/client/family/family-store';
import { sharedAncestorCount } from '#source/client/family/viewer-family';
import { discoveriesValue, StoriesTab, storiesPlace } from '#source/client/stories/stories-tabs';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { greatest } from '#source/domain/extremes';

export const storiesTabValues = {
  [StoriesTab.BEST]: '',
  [StoriesTab.BRANCHES]: StoriesTab.BRANCHES,
  [StoriesTab.DISCOVERIES]: discoveriesValue(''),
} satisfies Record<StoriesTab, string>;

export function shownStories(value: string): ShownStories {
  const { subject, tab } = storiesPlace(value);
  switch (tab) {
    case StoriesTab.BEST:
      return { subject: '', tab, topics: null };
    case StoriesTab.BRANCHES:
      return branchStories(subject);
    case StoriesTab.DISCOVERIES:
      return discoveryStories(subject);
  }
}

export function shownStoriesTabs(): ReadonlyArray<StoriesTab> {
  return Object.values(StoriesTab).filter((tab) => tab !== StoriesTab.BEST || hasBestDiscoveries());
}

export function storiesValue(wanted: string): string {
  const { subject, tab } = storiesPlace(wanted);
  switch (tab) {
    case StoriesTab.BEST:
      return hasBestDiscoveries() ? storiesTabValues[tab] : storiesTabValues[StoriesTab.BRANCHES];
    case StoriesTab.BRANCHES:
      return subject.length === 0 ? storiesTabValues[tab] : subject;
    case StoriesTab.DISCOVERIES:
      return [subject].includes(shownTab(subject)) ? wanted : storiesTabValues[tab];
  }
}

function branchStories(wanted: string): ShownStories {
  const { branches } = family();
  const branch = branches.find(({ id }) => id === wanted) ?? closestBranch(branches);
  const branchId = branch?.id ?? '';
  return {
    subject: branchId,
    tab: StoriesTab.BRANCHES,
    topics: {
      chosen: branchId,
      label: storiesTexts.branchesLabel,
      list: branches.map(({ id, name }) => ({ text: name, value: id })),
    },
  };
}

function closestBranch(branches: ReadonlyArray<Branch>): Branch | undefined {
  const counted = branches.map((branch) => ({
    branch,
    count: greatest(branch.basePeople.map((id) => sharedAncestorCount(id))),
  }));
  return counted.toSorted((one, other) => other.count - one.count).at(0)?.branch;
}

function discoveryStories(wanted: string): ShownStories {
  const tab = shownTab(wanted);
  return {
    subject: tab,
    tab: StoriesTab.DISCOVERIES,
    topics: {
      chosen: discoveriesValue(tab),
      label: discoveriesTexts.tabsLabel,
      list: shownTabs().map((each) => ({
        text: discoveriesTexts.tabs[each],
        value: discoveriesValue(each),
      })),
    },
  };
}

type ShownStories = { subject: string; tab: StoriesTab; topics: StoriesTopics | null };

type StoriesTopic = { text: string; value: string };

type StoriesTopics = { chosen: string; label: string; list: ReadonlyArray<StoriesTopic> };
