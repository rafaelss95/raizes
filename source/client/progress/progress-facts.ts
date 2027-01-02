import type {
  AncestorProof,
  GenerationProof,
  LineStop,
  PlaceCounts,
} from '#source/client/family/ancestor-proof';
import { isViewer } from '#source/client/app/viewer';
import { firstIncomplete } from '#source/client/family/ancestor-proof';
import { bloodKinship } from '#source/client/family/blood-kinship';
import { isGuest, personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { firstName, nameWithSurname } from '#source/client/family/names';
import { pathStartId } from '#source/client/family/path-level';
import { byGender } from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { percentText } from '#source/client/texts/percent-texts';
import { progressTexts } from '#source/client/texts/progress-texts';
import { childWords } from '#source/client/texts/questions-texts';

const parts = ['document', 'family', 'veryProbable', 'probable', 'reserved', 'unknown'] as const;

export enum StopTarget {
  PERSON = 'person',
  QUESTIONS = 'questions',
}

export function countText({ document, reserved, total }: PlaceCounts): string {
  const { counted, reservedCount } = progressTexts;
  return reserved > 0
    ? reservedCount
    : `${counted(document, total)}, ${percentText(document, total)}`;
}

export function explanationText({ hasRepeatedPeople }: AncestorProof): string {
  const startId = pathStartId();
  return [
    progressTexts.explanation(isViewer(startId) ? null : firstName(startId)),
    hasRepeatedPeople ? progressTexts.repeated : [],
    isGuest() ? confidenceTexts.guestPath : [],
  ]
    .flat()
    .join(' ');
}

export function headlineText(generations: ReadonlyArray<GenerationProof>): string {
  const distance = firstIncomplete(generations, ({ all }) => all) - 1;
  return distance > 0 && generations.some(({ all }) => all.reserved > 0)
    ? progressTexts.completeAmongDeceased(distance)
    : progressTexts.complete(distance);
}

export function partsIn(counts: ReadonlyArray<PlaceCounts>): ReadonlyArray<ProofPart> {
  return parts.filter((part) => counts.some((each) => each[part] > 0));
}

export function sidesText(generations: ReadonlyArray<GenerationProof>): string {
  const fatherReach = firstIncomplete(generations, ({ father }) => father) - 1;
  const motherReach = firstIncomplete(generations, ({ mother }) => mother) - 1;
  return progressTexts.completeSides(fatherReach, motherReach);
}

export function stopDetails(stop: LineStop): ReadonlyArray<string> {
  const { dependentCount, personId, unknownSides, unprovenIds } = stop;
  const { dependents, unknownParent, unknownParents, unproven } = progressTexts;
  return [
    unprovenIds.length === 0
      ? []
      : unproven(
          byGender(personId, childWords),
          unprovenIds.map((id) => nameWithSurname(id)),
        ),
    unknownSides.length > 1 ? unknownParents : unknownSides.map((side) => unknownParent[side]),
    dependentCount === 0 ? [] : dependents(dependentCount),
  ].flat();
}

export function stopPlace({ personId, side }: LineStop): string {
  const { sides, startPerson } = progressTexts;
  const kinship = bloodKinship(pathStartId(), personId) ?? startPerson;
  return [kinship, side == null ? [] : sides[side]].flat().join(', ');
}

export function stopTarget({ personId }: LineStop): StopTarget {
  return personOf(personId).isDeceased === true ? StopTarget.QUESTIONS : StopTarget.PERSON;
}

export function stopsByDistance(stops: ReadonlyArray<LineStop>): ReadonlyArray<DistantStops> {
  return [...groupedBy(stops, ({ distance }) => distance)].map(([distance, listed]) => ({
    distance,
    stops: listed,
  }));
}

export type DistantStops = { distance: number; stops: ReadonlyArray<LineStop> };

export type ProofPart = (typeof parts)[number];
