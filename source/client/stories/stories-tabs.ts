import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { isDiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { family } from '#source/client/family/family-store';

export enum StoriesTab {
  BEST = 'best',
  BRANCHES = 'branches',
  DISCOVERIES = 'discoveries',
}

const places = new Map<string, StoriesPlace>([
  ['', { subject: '', tab: StoriesTab.BEST }],
  [StoriesTab.BRANCHES, { subject: '', tab: StoriesTab.BRANCHES }],
]);

export function discoveriesValue(topic: string): string {
  return topic.length === 0
    ? StoriesTab.DISCOVERIES
    : [StoriesTab.DISCOVERIES, topic].join(VALUE_SEPARATOR);
}

export function isStoriesValue(value: string): boolean {
  const { subject, tab } = storiesPlace(value);
  switch (tab) {
    case StoriesTab.BEST:
      return true;
    case StoriesTab.BRANCHES:
      return subject.length === 0 || family().branches.some(({ id }) => id === subject);
    case StoriesTab.DISCOVERIES:
      return isDiscoveryTab(subject) && value === discoveriesValue(subject);
  }
}

export function storiesPlace(value: string): StoriesPlace {
  const [first = '', ...others] = value.split(VALUE_SEPARATOR);
  if (new Set<string>([StoriesTab.DISCOVERIES]).has(first)) {
    return { subject: others.join(VALUE_SEPARATOR), tab: StoriesTab.DISCOVERIES };
  }
  return places.get(value) ?? { subject: value, tab: StoriesTab.BRANCHES };
}

type StoriesPlace = { subject: string; tab: StoriesTab };
