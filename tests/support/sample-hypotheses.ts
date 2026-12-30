const base = { badge: 'Clue', bodyHtml: '<a class="link">Record</a>', branch: 'Lago' } as const;
export const sampleHypotheses = [
  { ...base, id: 'outside', isClue: true, personIds: ['grandfather'], title: 'Is Gil a cousin?' },
  { ...base, id: 'inside', isClue: false, personIds: ['grandfather'], title: 'Born in 1930' },
] as const;
