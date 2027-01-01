import type {
  AncestorProof,
  GenerationProof,
  LineStop,
  PlaceCounts,
} from '#source/client/family/ancestor-proof';
import { isViewer } from '#source/client/app/viewer';
import { ancestorProof, firstIncomplete } from '#source/client/family/ancestor-proof';
import { bloodKinship } from '#source/client/family/blood-kinship';
import { isGuest, personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { firstName, initials, nameWithSurname } from '#source/client/family/names';
import { pathStartId } from '#source/client/family/path-level';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { percentText } from '#source/client/texts/percent-texts';
import { progressTexts } from '#source/client/texts/progress-texts';
import { childWords } from '#source/client/texts/questions-texts';

const ARROW_ICON =
  '<svg aria-hidden="true" class="proof-arrow" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="m9 5 7 7-7 7"/></svg>';
const parts = ['document', 'family', 'veryProbable', 'probable', 'reserved', 'unknown'] as const;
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
  const fatherReach = firstIncomplete(generations, ({ father }) => father) - 1;
  const motherReach = firstIncomplete(generations, ({ mother }) => mother) - 1;
  const sidesText = progressTexts.completeSides(fatherReach, motherReach);
  return [
    `<h3 class="question-title">${headlineText(generations)}</h3>`,
    sidesText.length === 0 ? '' : `<p class="proof-sides-text">${sidesText}</p>`,
    legendHtml(generations),
    `<ul class="proof-generations">${generations.map((generation) => generationHtml(generation, chosenDistance)).join('')}</ul>`,
    `<p class="hint">${explanationText(proof)}</p>`,
    stops.length === 0 ? '' : stopsHtml(stops),
  ].join('');
}

function barHtml(counts: PlaceCounts): string {
  const spans = parts.flatMap((part) =>
    counts[part] === 0
      ? []
      : [
          `<span class="proof-part ${partClasses[part]}" style="--count:${String(counts[part])}"></span>`,
        ],
  );
  return `<span aria-hidden="true" class="proof-bar">${spans.join('')}</span>`;
}

function countText({ document, reserved, total }: PlaceCounts): string {
  const { counted, reservedCount } = progressTexts;
  return reserved > 0
    ? reservedCount
    : `${counted(document, total)}, ${percentText(document, total)}`;
}

function explanationText({ hasRepeatedPeople }: AncestorProof): string {
  const startId = pathStartId();
  const name = isViewer(startId) ? null : escapedHtml(firstName(startId));
  return [
    progressTexts.explanation(name),
    hasRepeatedPeople ? progressTexts.repeated : [],
    isGuest() ? confidenceTexts.guestPath : [],
  ]
    .flat()
    .join(' ');
}

function generationHtml(generation: GenerationProof, chosenDistance: number | null): string {
  const { all, distance } = generation;
  const halves = [FamilySide.FATHER, FamilySide.MOTHER].map((side) =>
    sideHtml(side, generation[side]),
  );
  const chosen = distance === chosenDistance ? ' data-chosen="true"' : '';
  return `<li class="proof-generation"${chosen}><div class="proof-line"><b class="proof-line-title">${progressTexts.generation(distance)}</b><span class="proof-line-count">${countText(all)}</span></div><div class="proof-halves">${halves.join('')}</div></li>`;
}

function headlineText(generations: ReadonlyArray<GenerationProof>): string {
  const distance = firstIncomplete(generations, ({ all }) => all) - 1;
  return distance > 0 && generations.some(({ all }) => all.reserved > 0)
    ? progressTexts.completeAmongDeceased(distance)
    : progressTexts.complete(distance);
}

function legendHtml(generations: ReadonlyArray<GenerationProof>): string {
  const items = parts.flatMap((part) =>
    generations.some(({ all }) => all[part] > 0)
      ? [
          `<li class="proof-legend-item"><span aria-hidden="true" class="proof-swatch ${partClasses[part]}"></span>${progressTexts[part]}</li>`,
        ]
      : [],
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
  const { dependentCount, personId, side, unknownSides, unprovenIds } = stop;
  const { isDeceased, name } = personOf(personId);
  const { dependents, sides, startPerson, unknownParent, unknownParents, unproven } = progressTexts;
  const kinship = bloodKinship(pathStartId(), personId) ?? startPerson;
  const place = [kinship, side == null ? [] : sides[side]].flat().join(', ');
  const childWord = byGender(personId, childWords);
  const missing = [
    unprovenIds.length === 0
      ? []
      : unproven(
          childWord,
          unprovenIds.map((id) => nameWithSurname(id)),
        ),
    unknownSides.length > 1 ? unknownParents : unknownSides.map((each) => unknownParent[each]),
  ].flat();
  const details = [missing, dependentCount === 0 ? [] : dependents(dependentCount)].flat();
  const target =
    isDeceased === true
      ? `data-question-id="${escapedHtml(personId)}"`
      : `data-person-id="${escapedHtml(personId)}"`;
  const color = side == null ? '' : ` ${sideClasses[side]}`;
  const dashed = unprovenIds.length === 0 ? '' : ' proof-letters-unproven';
  return `<li class="suggestion-item"><button class="suggestion-row proof-stop" ${target} type="button"><span aria-hidden="true" class="question-letters${color}${dashed}">${escapedHtml(initials(name))}</span><span><b class="suggestion-title">${escapedHtml(name)}</b><small class="suggestion-detail">${place}</small>${details.map((text) => `<small class="proof-missing suggestion-detail">${escapedHtml(text)}</small>`).join('')}</span>${ARROW_ICON}</button></li>`;
}

function stopsHtml(stops: ReadonlyArray<LineStop>): string {
  const distances = [...new Set(stops.map(({ distance }) => distance))];
  const sections = distances.map((distance) => {
    const listed = stops.filter((stop) => stop.distance === distance);
    return `<section class="question-section"><h3 class="question-section-title">${progressTexts.stopsAt(distance)} <small class="question-count">${String(listed.length)}</small></h3><ul class="suggestion-rows">${listed.map((stop) => stopHtml(stop)).join('')}</ul></section>`;
  });
  return `<h3 class="question-title proof-stops-title">${progressTexts.stops}</h3><p class="hint proof-stops-hint">${progressTexts.stopsHint}</p>${sections.join('')}`;
}

type ProofPart = Exclude<keyof PlaceCounts, 'total'>;
