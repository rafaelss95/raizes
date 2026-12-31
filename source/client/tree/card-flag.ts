import type { BirthOrigin } from '#source/client/family/birth-origin';
import type { Person } from '#source/client/family/family-types';
import { birthOrigin } from '#source/client/family/birth-origin';
import { escapedHtml } from '#source/client/page/dom';
import { Country, originCopy } from '#source/client/texts/origin-texts';

const PROBABLE_OPACITY = 0.6;
const drawings = {
  [Country.ARGENTINA]:
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#74acdf" d="M0 0h20v4.700H0zM0 9.300h20V14H0z"/><circle cx="10" cy="7" r="1.800" fill="#f6b40e"/>',
  [Country.BRAZIL]:
    '<path fill="#009739" d="M0 0h20v14H0z"/><path fill="#fedd00" d="M10 1.500 18.300 7 10 12.500 1.700 7z"/><circle cx="10" cy="7" r="3" fill="#012169"/>',
  [Country.FRANCE]:
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#002654" d="M0 0h6.700v14H0z"/><path fill="#ce1126" d="M13.300 0H20v14h-6.700z"/>',
  [Country.GERMANY]:
    '<path fill="#ffce00" d="M0 0h20v14H0z"/><path fill="#d00" d="M0 0h20v9.300H0z"/><path d="M0 0h20v4.700H0z"/>',
  [Country.ITALY]:
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#009246" d="M0 0h6.700v14H0z"/><path fill="#ce2b37" d="M13.300 0H20v14h-6.700z"/>',
  [Country.PORTUGAL]:
    '<path fill="#da291c" d="M0 0h20v14H0z"/><path fill="#046a38" d="M0 0h8v14H0z"/><circle cx="8" cy="7" r="3" fill="#ffe900"/><path fill="#da291c" d="M6.500 5.300h3v2.200a1.500 1.500 0 0 1-3 0z"/>',
  [Country.SPAIN]:
    '<path fill="#aa151b" d="M0 0h20v14H0z"/><path fill="#f1bf00" d="M0 3.500h20v7H0z"/>',
} satisfies Record<Country, string>;
const stateDrawings: ReadonlyMap<string, string> = new Map([
  [
    'BA',
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#d52b1e" d="M0 3.500h20v3.500H0zM0 10.500h20V14H0z"/><path fill="#0038a8" d="M0 0h8.500v7H0z"/><path fill="#fff" d="M4.250 1.200 7 5.900H1.500z"/>',
  ],
  [
    'GO',
    '<path fill="#ffdd00" d="M0 0h20v14H0z"/><path fill="#00994d" d="M0 0h20v1.750H0zM0 3.5h20v1.750H0zM0 7h20v1.750H0zM0 10.5h20v1.750H0z"/><path fill="#0a4ea2" d="M0 0h8.500v7H0z"/><path fill="#fff" d="M3.600 2.850h1.300v1.300H3.600zM1 .8h1.300v1.300H1zM6.200.8h1.300v1.300H6.200zM1 4.900h1.300v1.300H1zM6.200 4.900h1.300v1.300H6.200z"/>',
  ],
  ['MG', '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#d8000f" d="M10 1.800 16 12H4z"/>'],
  [
    'PR',
    '<path fill="#00863f" d="M0 0h20v14H0z"/><path fill="#fff" d="M0 0h5l15 10.500V14h-5L0 3.500z"/><circle cx="10" cy="7" r="3.800" fill="#1b3f94"/><path fill="none" stroke="#fff" stroke-width="1.100" d="M6.500 6.200q3.600-.9 6.800 1.800"/>',
  ],
  [
    'RJ',
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#5b9bd5" d="M10 0h10v7H10zM0 7h10v7H0z"/><circle cx="10" cy="7" r="3" fill="#f1c40f"/><circle cx="10" cy="7" r="2" fill="#00853f"/>',
  ],
  [
    'SE',
    '<path fill="#ffdf00" d="M0 0h20v14H0z"/><path fill="#00923f" d="M0 0h20v3.500H0zM0 7h20v3.500H0z"/><path fill="#28166f" d="M0 0h8.500v7H0z"/><path fill="#fff" d="M4.250 1.300 5.600 3.500 4.250 5.700 2.900 3.500zM1 .8h1.200V2H1zM6.300.8h1.200V2H6.300zM1 5h1.200v1.200H1zM6.300 5h1.200v1.200H6.300z"/>',
  ],
  [
    'SP',
    '<path fill="#fff" d="M0 0h20v14H0z"/><path d="M0 0h20v2H0zM0 4h20v2H0zM0 8h20v2H0zM0 12h20v2H0z"/><path fill="#d8000f" d="M0 0h9v8H0z"/><circle cx="4.500" cy="4" r="2.700" fill="#fff"/><circle cx="4.500" cy="4" r="1.200" fill="#1b4fa0"/>',
  ],
  [
    'TO',
    '<path fill="#fff" d="M0 0h20v14H0z"/><path fill="#003087" d="M0 0h13L0 9.500z"/><path fill="#ffcb00" d="M20 14H7L20 4.500z"/><circle cx="10" cy="7" r="2.400" fill="#f5a800"/>',
  ],
]);

export function cardFlagHtml(person: Person): string | null {
  const origin = birthOrigin(person);
  if (origin == null) {
    return null;
  }
  const { isProbable, state } = origin;
  const code = state == null ? '' : `<span class="card-flag-state">${state}</span>`;
  return `<span aria-hidden="true" class="card-flag${isProbable ? ' probable' : ''}" data-part="card-flag" title="${escapedHtml(originCopy.sentence(origin))}"><img alt="" class="card-flag-picture" src="${flagPicture(origin)}" />${code}</span>`;
}

export function flagPicture({ country, isProbable, state }: BirthOrigin): string {
  const opacity = isProbable ? PROBABLE_OPACITY : 1;
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 14"><g opacity="${opacity}">${stateDrawings.get(state ?? '') ?? drawings[country]}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(picture)}`;
}

export function spokenOrigin(person: Person): string | null {
  const origin = birthOrigin(person);
  return origin == null ? null : originCopy.sentence(origin);
}
