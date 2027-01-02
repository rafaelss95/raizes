import type { GenerationProof, LineStop, PlaceCounts } from '#source/client/family/ancestor-proof';
import type { ProofPart } from '#source/client/progress/progress-facts';
import { ancestorProof } from '#source/client/family/ancestor-proof';
import { personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { initials } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import {
  countText,
  explanationText,
  headlineText,
  partsIn,
  sidesText,
  stopDetails,
  stopPlace,
  stopsByDistance,
  stopTarget,
  StopTarget,
} from '#source/client/progress/progress-facts';
import { progressTexts } from '#source/client/texts/progress-texts';

const ARROW_ICON =
  '<svg aria-hidden="true" class="proof-arrow" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="m9 5 7 7-7 7"/></svg>';
const partClasses = {
  document: 'proof-document',
  family: 'proof-family',
  probable: 'proof-probable',
  reserved: 'proof-reserved',
  unknown: 'proof-unknown',
  veryProbable: 'proof-very-probable',
} satisfies Record<ProofPart, string>;
const sideClasses = {
  [FamilySide.FATHER]: 'proof-father',
  [FamilySide.MOTHER]: 'proof-mother',
} satisfies Record<FamilySide, string>;

export function progressHtml(chosenDistance: number | null): string {
  const proof = ancestorProof();
  const { generations, stops } = proof;
  const sides = sidesText(generations);
  return [
    `<h3 class="question-title">${headlineText(generations)}</h3>`,
    sides.length === 0 ? '' : `<p class="proof-sides-text">${sides}</p>`,
    legendHtml(generations),
    `<ul class="proof-generations">${generations.map((generation) => generationHtml(generation, chosenDistance)).join('')}</ul>`,
    `<p class="hint">${escapedHtml(explanationText(proof))}</p>`,
    stops.length === 0 ? '' : stopsHtml(stops),
  ].join('');
}

function barHtml(counts: PlaceCounts): string {
  const spans = partsIn([counts]).map(
    (part) =>
      `<span class="proof-part ${partClasses[part]}" style="--count:${String(counts[part])}"></span>`,
  );
  return `<span aria-hidden="true" class="proof-bar">${spans.join('')}</span>`;
}

function generationHtml(generation: GenerationProof, chosenDistance: number | null): string {
  const { all, distance } = generation;
  const halves = [FamilySide.FATHER, FamilySide.MOTHER].map((side) =>
    sideHtml(side, generation[side]),
  );
  const chosen = distance === chosenDistance ? ' data-chosen="true"' : '';
  return `<li class="proof-generation"${chosen}><div class="proof-line"><b class="proof-line-title">${progressTexts.generation(distance)}</b><span class="proof-line-count">${countText(all)}</span></div><div class="proof-halves">${halves.join('')}</div></li>`;
}

function legendHtml(generations: ReadonlyArray<GenerationProof>): string {
  const items = partsIn(generations.map(({ all }) => all)).map(
    (part) =>
      `<li class="proof-legend-item"><span aria-hidden="true" class="proof-swatch ${partClasses[part]}"></span>${progressTexts[part]}</li>`,
  );
  return `<ul aria-label="${progressTexts.legend}" class="proof-legend">${items.join('')}</ul>`;
}

function sideHtml(side: FamilySide, counts: PlaceCounts): string {
  const { counted, unprovenCount, reservedCount, sideShort } = progressTexts;
  const { document, probable, reserved, total, veryProbable } = counts;
  const unproven = probable + veryProbable;
  const text = reserved > 0 ? reservedCount : counted(document, total);
  const doubt = unproven === 0 ? '' : ` <i class="proof-doubt">${unprovenCount(unproven)}</i>`;
  return `<div class="proof-half">${barHtml(counts)}<small class="proof-half-text"><b class="${sideClasses[side]}">${sideShort[side]}</b> ${text}${doubt}</small></div>`;
}

function stopHtml(stop: LineStop): string {
  const { personId, side, unprovenIds } = stop;
  const { name } = personOf(personId);
  const color = side == null ? '' : ` ${sideClasses[side]}`;
  const dashed = unprovenIds.length === 0 ? '' : ' proof-letters-unproven';
  const details = stopDetails(stop).map(
    (text) => `<small class="proof-missing suggestion-detail">${escapedHtml(text)}</small>`,
  );
  return `<li class="suggestion-item"><button class="suggestion-row proof-stop" ${targetHtml(stop)} type="button"><span aria-hidden="true" class="question-letters${color}${dashed}">${escapedHtml(initials(name))}</span><span><b class="suggestion-title">${escapedHtml(name)}</b><small class="suggestion-detail">${stopPlace(stop)}</small>${details.join('')}</span>${ARROW_ICON}</button></li>`;
}

function stopsHtml(stops: ReadonlyArray<LineStop>): string {
  const sections = stopsByDistance(stops).map(
    ({ distance, stops: listed }) =>
      `<section class="question-section"><h3 class="question-section-title">${progressTexts.stopsAt(distance)} <small class="question-count">${String(listed.length)}</small></h3><ul class="suggestion-rows">${listed.map((stop) => stopHtml(stop)).join('')}</ul></section>`,
  );
  return `<h3 class="question-title proof-stops-title">${progressTexts.stops}</h3><p class="hint proof-stops-hint">${progressTexts.stopsHint}</p>${sections.join('')}`;
}

function targetHtml(stop: LineStop): string {
  const id = escapedHtml(stop.personId);
  switch (stopTarget(stop)) {
    case StopTarget.PERSON:
      return `data-person-id="${id}"`;
    case StopTarget.QUESTIONS:
      return `data-question-id="${id}"`;
  }
}
