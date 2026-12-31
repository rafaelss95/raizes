import type { FamilyDocument } from '#source/client/family/family-types';

const WEB_ADDRESS_PATTERN = /^https?:\/\//u;

export function originLines({ address, location }: FamilyDocument): ReadonlyArray<string> {
  return WEB_ADDRESS_PATTERN.test(address) ? [location, address] : [location];
}
