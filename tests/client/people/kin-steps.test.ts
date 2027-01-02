import { expect, test } from 'vitest';
import { storeStartPerson } from '#source/client/app/start-person';
import { setFamily } from '#source/client/family/family-store';
import { kinSteps } from '#source/client/people/kin-steps';
import { sampleFamily } from '#tests/support/sample-family';

test('works out the kinship of each person, but only from a chosen start', () => {
  setFamily(sampleFamily);
  expect(kinSteps()).toStrictEqual([]);
  storeStartPerson('child');
  const steps = kinSteps();
  for (const step of steps) {
    step();
  }
  expect(steps).toHaveLength(sampleFamily.people.length);
});
