import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { discoveryTabs, DiscoveryTab } from '#source/client/discoveries/discovery-tabs';

export function shownTab(wanted: string): DiscoveryTab {
  const tabs = shownTabs();
  const [first = DiscoveryTab.CASES] = tabs;
  return tabs.find((tab) => [wanted].includes(tab)) ?? first;
}

export function shownTabs(): ReadonlyArray<DiscoveryTab> {
  return discoveryTabs.filter((tab) => discoverySections(tab).length > 0);
}
