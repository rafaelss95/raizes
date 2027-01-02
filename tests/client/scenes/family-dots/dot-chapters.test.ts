import { beforeEach, expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { family, setFamily } from '#source/client/family/family-store';
import { dotChapters } from '#source/client/scenes/family-dots/dot-chapters';
import { dotTexts, everyoneTitle, Trade, tradeIn } from '#source/client/texts/family-dots-texts';
import { writtenFamily } from '#tests/support/written-family';

beforeEach(() => {
  setFamily(writtenFamily());
  setViewer('child');
});

test('keeps every person once in each chapter', () => {
  const everyone = family()
    .people.map(({ id }) => id)
    .toSorted();
  for (const { groups } of dotChapters('child')) {
    expect(groups.flatMap(({ ids }) => ids).toSorted()).toStrictEqual(everyone);
  }
});

test('begins with the count of the family and with the person in the middle', () => {
  const [first] = dotChapters('child').map(({ groups, title }) => ({
    ids: groups.flatMap(({ ids }) => ids),
    title,
  }));
  expect(first?.title).toBe(everyoneTitle(family().people.length));
  expect(first?.ids.indexOf('child')).toBe(0);
});

test('puts each parent on a side', () => {
  const sides = dotChapters('child').find(({ title }) => title === dotTexts.sides);
  const sideOf = (id: string): string | undefined =>
    sides?.groups.find(({ ids }) => ids.includes(id))?.name;
  expect(sideOf('father')).toBe(dotTexts.fatherSide);
  expect(sideOf('mother')).toBe(dotTexts.motherSide);
  expect(sideOf('child')).toBe(dotTexts.otherKin);
});

test('leaves who has no answer in the last group', () => {
  for (const { groups } of dotChapters('child')) {
    expect(groups.slice(0, -1).every(({ isUnknown }) => !isUnknown)).toBe(true);
  }
});

test.each([
  ['alferes', Trade.ARMS],
  ['coadjutor', Trade.CHURCH],
  ['domestica', Trade.HOME],
  ['juis', Trade.LAW],
  ['emgenho', Trade.FARM],
  ['lavradora', Trade.FARM],
  ['commerciante', Trade.CRAFT],
  ['rey', null],
])('reads the trade written as %s', (text, trade) => expect(tradeIn(text)).toBe(trade));
