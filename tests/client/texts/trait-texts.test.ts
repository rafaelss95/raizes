import { expect, test } from 'vitest';
import { DocumentState, TraitKind, UnknownTrait } from '#source/client/family/person-traits';
import { traitNames, traitText } from '#source/client/texts/trait-texts';
import { sceneFamily } from '#tests/support/scene-family';

test.each([
  { kind: TraitKind.DOCUMENTS, text: traitNames.documented, value: DocumentState.WITH },
  { kind: TraitKind.DOCUMENTS, text: 'other', value: 'other' },
  { kind: TraitKind.ERAS, text: 'Século 19', value: '19' },
  { kind: TraitKind.PLACES, text: 'Porto', value: 'harbor' },
  { kind: TraitKind.PLACES, text: 'Vale, Praia', value: 'valley' },
  { kind: TraitKind.PLACES, text: 'Bahia (estado)', value: 'BA' },
  { kind: TraitKind.PLACES, text: 'Nowhere (estado)', value: 'Nowhere' },
  { kind: TraitKind.PLACES, text: traitNames.unplaced, value: UnknownTrait.PLACE },
  { kind: TraitKind.SURNAMES, text: 'Lago', value: 'Lago' },
])('names $value of $kind', ({ kind, text, value }) => {
  expect(traitText(kind, value, sceneFamily.places)).toBe(text);
});
