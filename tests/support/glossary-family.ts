import type { Box, DocumentLine, Family } from '#source/client/family/family-types';
import { familyWithPerson, sampleDocument, sceneFamily } from '#tests/support/scene-family';

const box: Box = [0, 0, 1, 1];
const lineBox: DocumentLine['box'] = [0, 0, 0, 1, 1, 1];
const lineTexts = [
  'O Alf.s [Gil|grandfather], inven~',
  'tariante, disse que o dito gado',
  'era do Supplicante. O dito Supplicante assigna.',
];

export function glossaryFamily(): Family {
  const { people } = familyWithPerson('grandfather', {
    notes: ['Era alferes das ordenanças.', 'O alferes morou no Porto.'],
  });
  return {
    ...sceneFamily,
    documents: [
      {
        ...sampleDocument,
        modernText: 'Gil era inventariante.',
        passages: [{ box, lines: lineTexts.map((text) => ({ box: lineBox, text })), sheet: 0 }],
        todayText: { sentences: [{ places: [], text: 'O alferes Gil falou com o suplicante.' }] },
      },
      { ...sampleDocument, id: 'older', modernText: 'Um alferes.', passages: [], year: '1800' },
    ],
    people,
  };
}
