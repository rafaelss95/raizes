import { expect, test } from 'vitest';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type { StoryPart } from '#source/client/stories/branch-story';
import { setFamily } from '#source/client/family/family-store';
import { writeStories } from '#source/client/scenes/book/book-stories';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { branchStory } from '#source/client/stories/branch-story';
import { placedNames } from '#source/client/stories/story-names';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { quietSampling } from '#tests/client/scenes/fakes/book-choice';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { storyFamily } from '#tests/support/story-family';

const LINE_BREAK_PATTERN = /\n/gu;

function textsOf({
  paragraphs,
  route,
  summary,
  title,
  warnings,
}: StoryPart): ReadonlyArray<string> {
  return [title, summary, route, warnings, paragraphs]
    .flat()
    .map((text) => placedNames(text).plain);
}

async function writtenStories(): Promise<WrittenStories> {
  setFamily(storyFamily);
  const writer = await createdWriter();
  writer.startPage();
  await writeStories(writer, quietSampling.rest);
  return { pages: await pageTexts(await writer.finish('Book')), writer };
}

test('writes the same text as the window, one branch after another', async () => {
  const { pages } = await writtenStories();
  const written = pages.join('\n').replaceAll(LINE_BREAK_PATTERN, ' ');
  for (const { id, name } of storyFamily.branches) {
    expect(written).toContain(storiesTexts.branchName(name));
    for (const text of branchStory(id).flatMap((part) => textsOf(part))) {
      expect(written).toContain(text);
    }
  }
});

test('mentions each person on the page that has the name', async () => {
  const { pages, writer } = await writtenStories();
  for (const { id, name } of storyFamily.people) {
    for (const page of writer.pagesOf(id)) {
      expect(pages[page - 1]).toContain(name.split(' ').at(0));
    }
  }
  expect(writer.pagesOf('founder')).toStrictEqual([1]);
  expect(writer.pagesOf('partner')).toStrictEqual([1, 3]);
});

type WrittenStories = { pages: ReadonlyArray<string>; writer: BookWriter };
