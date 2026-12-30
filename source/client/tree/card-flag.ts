import type { BirthOrigin } from '#source/client/family/birth-origin';
import type { Person } from '#source/client/family/family-types';
import { birthOrigin } from '#source/client/family/birth-origin';
import { escapedHtml } from '#source/client/page/dom';
import { Country, originCopy } from '#source/client/texts/origin-texts';

const PROBABLE_OPACITY = 0.6;
const drawings = {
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

export function cardFlagHtml(person: Person): string | null {
  const origin = birthOrigin(person);
  if (origin == null) {
    return null;
  }
  const { isProbable, state } = origin;
  const code = state == null ? '' : `<span>${state}</span>`;
  return `<span aria-hidden="true" class="card-flag${isProbable ? ' probable' : ''}" title="${escapedHtml(originCopy.sentence(origin))}"><img alt="" src="${pictureOf(origin)}" />${code}</span>`;
}

function pictureOf({ country, isProbable }: BirthOrigin): string {
  const opacity = isProbable ? PROBABLE_OPACITY : 1;
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 14"><g opacity="${opacity}">${drawings[country]}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(picture)}`;
}

export function spokenOrigin(person: Person): string | null {
  const origin = birthOrigin(person);
  return origin == null ? null : originCopy.sentence(origin);
}
