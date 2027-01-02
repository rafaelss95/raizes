export enum AboutTab {
  LEVELS = '',
  SITES = 'sites',
}

const tabs = new Set<string>(Object.values(AboutTab));

export function isAboutTab(value: string): value is AboutTab {
  return tabs.has(value);
}
