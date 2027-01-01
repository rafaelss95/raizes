import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import {
  godparentGroups,
  godparentWithSpouse,
  groupText,
} from '#source/client/family/godparent-groups';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { familyWith } from '#tests/support/linked-family';

const wife = { name: 'Ana Porto', note: 'Neighbor.', spouse: 'Rui Porto' };
const husband = { name: 'Rui Porto' };

beforeEach(() => setFamily(familyWith({})));

test('joins two godparents who are married to each other, whoever tells it', () => {
  const couple = { name: 'Ana Porto', note: 'Neighbor.' };
  expect(godparentGroups([husband, wife])).toStrictEqual([
    { isCouple: true, members: [husband, couple] },
  ]);
  expect(godparentGroups([wife, husband])).toStrictEqual([
    { isCouple: true, members: [couple, husband] },
  ]);
});

test('joins a couple of the tree by what the tree already knows', () => {
  const grandparents = [{ personId: 'grandfather' }, { personId: 'grandmother' }];
  expect(godparentGroups(grandparents)).toStrictEqual([{ isCouple: true, members: grandparents }]);
});

test('keeps apart who is married to someone else', () => {
  const others = [{ name: 'Gil' }, wife];
  expect(godparentGroups(others)).toStrictEqual(
    others.map((godparent) => ({ isCouple: false, members: [godparent] })),
  );
  expect(others.map((godparent) => godparentWithSpouse(godparent, others))).toStrictEqual(others);
});

test('keeps apart someone of the tree and someone outside it', () => {
  const godparents = [{ personId: 'grandfather' }, { name: 'Ana Porto' }];
  expect(godparentGroups(godparents)).toStrictEqual(
    godparents.map((godparent) => ({ isCouple: false, members: [godparent] })),
  );
});

test('tells each one of a couple who the other is', () => {
  const both = [husband, wife];
  expect(godparentWithSpouse(husband, both)).toStrictEqual({ ...husband, spouse: wife.name });
});

test('writes a couple in a running text with one remark for both', () => {
  const texts = godparentGroups([husband, wife, { name: 'Gil', spouse: 'Eva' }]).map((group) =>
    groupText(group),
  );
  expect(texts).toStrictEqual([
    `Rui Porto e Ana Porto (Neighbor) (${godparentTexts.coupleInText})`,
    'Gil (Cônjuge de Eva)',
  ]);
});
