import { expect, test, vi } from 'vitest';
import { rememberedByFamily, rememberedByPerson } from '#source/client/family/family-memory';
import { family, setFamily } from '#source/client/family/family-store';
import { sampleFamily } from '#tests/support/sample-family';

test('counts once for each family', () => {
  setFamily(sampleFamily);
  const count = vi.fn<() => number>(() => family().people.length);
  const remembered = rememberedByFamily(count);
  expect(remembered()).toBe(sampleFamily.people.length);
  remembered();
  expect(count).toHaveBeenCalledOnce();
  setFamily({ ...sampleFamily, people: [] });
  expect(remembered()).toBe(0);
});

test('counts once for each person, even when there is nothing to tell', () => {
  setFamily(sampleFamily);
  const find = vi.fn<(id: string) => string | null>(() => null);
  const remembered = rememberedByPerson(find);
  expect(remembered('child')).toBeNull();
  expect(remembered('child')).toBeNull();
  expect(find).toHaveBeenCalledOnce();
  remembered('father');
  expect(find).toHaveBeenLastCalledWith('father');
});
