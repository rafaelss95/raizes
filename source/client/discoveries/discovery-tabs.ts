export enum DiscoveryTab {
  CASES = 'cases',
  RECORDS = 'records',
  SLAVERY = 'slavery',
  WORK = 'work',
}

export const discoveryTabs = [
  DiscoveryTab.RECORDS,
  DiscoveryTab.CASES,
  DiscoveryTab.WORK,
  DiscoveryTab.SLAVERY,
] as const;
const tabNames = new Set<string>(discoveryTabs);

export function isDiscoveryTab(value: string): boolean {
  return value.length === 0 || tabNames.has(value);
}
