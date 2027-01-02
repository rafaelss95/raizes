import type { Person } from '#source/client/family/family-types';
import type { PlacedPerson } from '#source/client/tree/canopy-types';
import type { ScenePart } from '#source/client/tree/scene-part';
import { viewState } from '#source/client/app/view-state';
import { personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { weakLinkWords } from '#source/client/family/link-words';
import { twinWord } from '#source/client/family/twins';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle } from '#source/client/texts/kinship-words';
import { treeCopy } from '#source/client/texts/tree-texts';
import { spokenOrigin } from '#source/client/tree/card-flag';
import { spokenKinMarks } from '#source/client/tree/card-kin-marks';
import { scenePart } from '#source/client/tree/scene-part';

export function cardPart(placed: PlacedPerson): ScenePart<CardLook> {
  const { height, id, x, y } = placed;
  const person = personOf(id);
  const relation = kinshipOf(viewState.rootId, id);
  const kinship = relation.word === kinshipCopy.root ? treeCopy.shortRoot : kinshipTitle(relation);
  const label = [
    person.name,
    kinship,
    spokenKinMarks(person),
    twinWord(id) ?? [],
    spokenOrigin(person) ?? [],
    weakLinkWords(id) ?? [],
  ]
    .flat()
    .join(', ');
  const column = [
    { x, y },
    { x, y: y + height },
  ];
  return scenePart(id, column, { kinship, label, person, placed });
}

export type CardLook = { kinship: string; label: string; person: Person; placed: PlacedPerson };
