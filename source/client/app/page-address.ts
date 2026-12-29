export enum AddressKey {
  BRANCHES = 'branches',
  HIGHLIGHT = 'highlight',
  LEGEND = 'legend',
  PERSON = 'person',
  REACH = 'reach',
  START = 'start',
  VIEW = 'view',
}

export function personAddress(id: string): string {
  const address = new URL(location.pathname, location.origin);
  address.searchParams.set(AddressKey.PERSON, id);
  return address.href;
}
