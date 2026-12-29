import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { writeBranches } from '#source/client/scenes/book/book-branches';
import { writeBookTree } from '#source/client/scenes/book/book-tree';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { branchTitle, continuedText } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { sceneFamily } from '#tests/support/scene-family';

const LINE_LENGTH = 9;
const elders = [...Array.from({ length: LINE_LENGTH }).keys()].map((index) => elder(index));

function elder(index: number): Person {
  const parents = [`elder-${String(index + 1)}`].slice(0, LINE_LENGTH - 1 - index);
  return {
    children: [],
    ...(parents.length > 0 && { father: parents.join('') }),
    generation: index,
    id: `elder-${String(index)}`,
    isDeceased: true,
    links: [],
    name: `Elder${String(index)} Lago`,
    notes: [],
    proof: Proof.FAMILY,
    shortBirth: '',
    sources: [],
    spouses: [],
  };
}

test('draws every older generation, one branch at a time', async () => {
  openWholePage({ family: { ...sceneFamily, people: [sceneFamily.people, elders].flat() } });
  const writer = await createdWriter();
  const summits = writeBookTree(writer, { rootId: 'elder-0', step: 122, top: 112 });
  writer.startPage();
  writeBranches(writer, summits);
  expect(elders.filter(({ id }) => writer.pagesOf(id).length === 0)).toStrictEqual([]);
  const [tree, first, second] = await pageTexts(await writer.finish('Sample'));
  expect(tree).toContain(continuedText(2));
  expect(first).toContain(branchTitle('Elder3 Lago'));
  expect(first).toContain(continuedText(3));
  expect(second).toContain(branchTitle('Elder6 Lago'));
});
