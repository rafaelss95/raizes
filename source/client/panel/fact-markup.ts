import type { Fact, FactOrigin, FactValue } from '#source/client/panel/facts';
import type { ShownPlace } from '#source/client/panel/place-lines';
import { proofColor } from '#source/client/family/proof-color';
import { escapedHtml } from '#source/client/page/dom';
import { OriginLayout } from '#source/client/panel/facts';
import { placeHtml } from '#source/client/panel/place-lines';
import { sourceLinkHtml } from '#source/client/panel/source-links';

export function originsHtml({ origins }: Pick<Fact, 'origins'>): string {
  return origins.map((origin) => originHtml(origin)).join('');
}

export function valueHtml({ after, before, origin, places, reason }: FactValue): string {
  const shown = places.map((place) => factPlaceHtml(place)).join('; ');
  const why = reason == null ? '' : `<div class="twin-reason">${escapedHtml(reason)}</div>`;
  const words = origin == null ? '' : ` <span class="fact-origin">${origin}</span>`;
  return `${escapedHtml(before)}${shown}${why}${escapedHtml(after)}${words}`;
}

function factPlaceHtml(place: ShownPlace): string {
  return `<span class="fact-place">${placeHtml(place)}</span>`;
}

function originHtml({ layout, proof, source }: FactOrigin): string {
  const html = source == null ? '' : sourceLinkHtml(source);
  switch (layout) {
    case OriginLayout.MARKED:
      return `<div class="origin">${dotHtml(proof)}<span>${html}</span></div>`;
    case OriginLayout.PLAIN:
      return `<div class="origin">${html}</div>`;
  }
}

function dotHtml(proof: FactOrigin['proof']): string {
  return proof == null
    ? ''
    : `<span class="fact-dot" style="background:${proofColor(proof)}"></span>`;
}
