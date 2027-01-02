import type { TextStyle } from '#source/client/scenes/book/book-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type { StoryPart } from '#source/client/stories/branch-story';
import type { PlacedName } from '#source/client/stories/story-names';
import { family } from '#source/client/family/family-store';
import {
  bookColors,
  CONTENT_WIDTH_IN_POINTS,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { branchStory } from '#source/client/stories/branch-story';
import { placedNames } from '#source/client/stories/story-names';
import { storiesTexts } from '#source/client/texts/stories-texts';

const LEAST_ROOM_FOR_PART = 90;
const branchStyle = { ...textStyles.heading, lineHeight: 26, size: 20 };
const warningStyle = { ...textStyles.caption, color: bookColors.warning };

export async function writeStories(
  writer: BookWriter,
  rest: () => Promise<void>,
): Promise<ReadonlyArray<number>> {
  const branchPages: number[] = [];
  writer.write(storiesTexts.title, textStyles.heading);
  for (const [index, { id, name }] of family().branches.entries()) {
    if (index > 0) {
      writer.startPage();
    }
    branchPages.push(writer.pageNumber);
    writer.skip(8);
    writer.write(storiesTexts.branchName(name), branchStyle);
    writer.skip(4);
    await rest();
    for (const part of branchStory(id)) {
      await rest();
      writePart(writer, part);
    }
  }
  return branchPages;
}

function mentionNames(writer: BookWriter, names: ReadonlyArray<PlacedName>, line: LineRange): void {
  for (const { id, start } of names) {
    if (start < line.start || start > line.end) {
      continue;
    }
    writer.mention(id);
  }
}

function writeNamed(writer: BookWriter, text: string, style: TextStyle): void {
  const { names, plain } = placedNames(text);
  writer.room(style.lineHeight * 2);
  let start = 0;
  for (const line of writer.wrapped(plain, style, CONTENT_WIDTH_IN_POINTS)) {
    writer.write(line, style);
    const end = start + line.length;
    mentionNames(writer, names, { end, start });
    start = end + 1;
  }
  writer.skip(7);
}

function writePart(writer: BookWriter, part: StoryPart): void {
  const { paragraphs, route, summary, title, warnings } = part;
  if (title.length > 0) {
    writer.skip(12);
    writer.room(LEAST_ROOM_FOR_PART);
    writer.write(title, textStyles.section);
    writer.skip(3);
  }
  for (const text of [summary, route].filter(({ length }) => length > 0)) {
    writeNamed(writer, text, textStyles.caption);
  }
  for (const warning of warnings) {
    writeNamed(writer, warning, warningStyle);
  }
  for (const paragraph of paragraphs) {
    writeNamed(writer, paragraph, textStyles.body);
  }
}

type LineRange = { end: number; start: number };
