import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { writeBranches } from '#source/client/scenes/book/book-branches';
import { writeBookTree } from '#source/client/scenes/book/book-tree';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { branchTitle, continuedText } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { quietSampling } from '#tests/client/scenes/fakes/book-choice';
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
    relationships: [],
    shortBirth: '',
    sources: [],
  };
}

async function writtenTree(people: ReadonlyArray<Person>): Promise<WrittenTree> {
  openWholePage({ family: { ...sceneFamily, people: [sceneFamily.people, people].flat() } });
  const writer = await createdWriter();
  const summits = writeBookTree(writer, { rootId: 'elder-0', step: 122, top: 112 });
  writer.startPage();
  await writeBranches({ rest: quietSampling.rest, writer }, summits);
  const missing = people.filter(({ id }) => writer.pagesOf(id).length === 0);
  const pages = await pageTexts(await writer.finish('Sample'));
  return { missing: missing.map(({ id }) => id), pages };
}

test('draws every older generation, one branch at a time', async () => {
  const { missing, pages } = await writtenTree(elders);
  const [tree, first, second] = pages;
  expect(missing).toStrictEqual([]);
  expect(tree).toContain(continuedText(2));
  expect(first).toContain(branchTitle('Elder3 Lago'));
  expect(first).toContain(continuedText(3));
  expect(second).toContain(branchTitle('Elder6 Lago'));
});

test.each(['elder-1', 'elder-2', 'elder-4'])(
  'draws the generations above the unknown "%s"',
  async (unknown) => {
    const people = elders.map((person) => ({ ...person, isPlaceholder: person.id === unknown }));
    const { missing } = await writtenTree(people);
    expect(missing).toStrictEqual([unknown]);
  },
);

test('draws a branch once when the parents go around in a circle', async () => {
  const oldest = { ...elder(LINE_LENGTH - 1), father: 'elder-0' };
  const people = [elders.slice(0, -1), oldest].flat();
  const { missing, pages } = await writtenTree(people);
  expect(missing).toStrictEqual([]);
  expect(pages.length).toBeLessThan(LINE_LENGTH + 2);
});

type WrittenTree = { missing: ReadonlyArray<string>; pages: ReadonlyArray<string> };
