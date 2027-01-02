import { expect, test } from 'vitest';
import { stateNames } from '#source/client/texts/map-texts';
import { inStateText } from '#source/client/texts/state-texts';

test('puts the right preposition before each state', () => {
  const states = ['BA', 'MG', 'RJ'].map((code) => String(stateNames.get(code)));
  const prepositions = states.map((state) => inStateText(state).replace(` ${state}`, ''));
  expect(prepositions).toStrictEqual(['na', 'em', 'no']);
});
