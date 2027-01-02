import type { Person } from '#source/client/family/family-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { ancestorLines } from '#source/client/family/ancestor-numbers';
import { kinshipOf } from '#source/client/family/kinship';
import { firstName, initials } from '#source/client/family/names';
import {
  bookProofColor,
  bookYears,
  lifeEvents,
  personFacts,
} from '#source/client/scenes/book/book-people';
import {
  bookColors,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { bookNumberText, bookTexts, bookRepeatedText } from '#source/client/texts/book-texts';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipInSentence } from '#source/client/texts/kinship-words';
import { viewCopy } from '#source/client/texts/view-texts';

const facts = { label: 86 };
const LAST_SHARED_TOP = 340;

export function writePerson(writer: BookWriter, rootId: string, person: Person): void {
  const { id, name, notes } = person;
  if (writer.top > LAST_SHARED_TOP) {
    writer.startPage();
  } else {
    writer.skip(36);
  }
  const start = writer.top;
  writer.mention(id);
  const face = { radius: 28, x: pageSize.side + 28 };
  writer.circle(face.x, writer.top + face.radius, face.radius, { border: bookColors.accent });
  const faceStyle = { ...textStyles.heading, color: bookColors.accent, size: 18 };
  writer.line(initials(name), writer.top + face.radius + 6, faceStyle, {
    align: TextAlign.CENTER,
    width: face.radius * 2,
    x: pageSize.side,
  });
  const place = { width: CONTENT_WIDTH_IN_POINTS - 72, x: pageSize.side + 72 };
  writer.skip(6);
  writer.write(name, { ...textStyles.heading, lineHeight: 24, size: 20 }, place);
  const lines = ancestorLines(rootId, id);
  const [line] = lines;
  const number = line == null ? '' : bookNumberText(line.number);
  const kinshipTexts = [kinshipText(rootId, id), bookYears(person) ?? '', number].filter(
    (text) => text.length > 0,
  );
  writer.write(kinshipTexts.join(', '), textStyles.caption, place);
  if (lines.length > 1) {
    writer.write(
      bookRepeatedText(lines.map(({ number: ofLine }) => ofLine)),
      textStyles.caption,
      place,
    );
  }
  writer.moveTo(Math.max(writer.top, start + face.radius * 2) + 16);
  writeFacts(writer, person);
  writeLife(writer, person);
  writeText(writer, bookTexts.notes, notes);
}

export function writeText(writer: BookWriter, title: string, texts: ReadonlyArray<string>): void {
  if (texts.every((text) => text.length === 0)) {
    return;
  }
  writer.skip(14);
  writer.room(50);
  writer.write(title, textStyles.section);
  for (const text of texts) {
    writer.write(text, textStyles.body);
    writer.skip(5);
  }
}

export function kinshipText(rootId: string, id: string): string {
  const kinship = capitalized(kinshipInSentence(kinshipOf(rootId, id)));
  return id === rootId ? '' : viewCopy.ofPerson(kinship, firstName(rootId));
}

function writeFacts(writer: BookWriter, person: Person): void {
  for (const { label, note, proof, text } of personFacts(person)) {
    const style = { ...textStyles.body, lineHeight: 14, size: 10.5 };
    const width = CONTENT_WIDTH_IN_POINTS - facts.label - 16;
    writer.room(Math.min(3, writer.wrapped(text, style, width).length) * style.lineHeight + 8);
    writer.rule();
    writer.skip(4);
    writer.line(label, writer.top + 10, { ...textStyles.label, size: 9 });
    const dotX = pageSize.width - pageSize.side - 4;
    writer.circle(dotX, writer.top + 7, 2.6, { fill: bookProofColor(proof) });
    const column = { width, x: pageSize.side + facts.label };
    writer.write(text, style, column);
    if (note.length > 0) {
      writer.write(note, textStyles.caption, column);
    }
    writer.skip(4);
  }
}

function writeLife(writer: BookWriter, person: Person): void {
  const events = lifeEvents(person);
  if (events.length < 2) {
    return;
  }
  writer.skip(14);
  writer.room(60);
  writer.write(bookTexts.life, textStyles.section);
  const step = 17;
  for (const [index, { age, text, year }] of events.entries()) {
    writer.room(step);
    const y = writer.top + 9;
    if (index > 0 && writer.top > pageSize.top) {
      writer.rectangle(
        { height: step, width: 1.4, x: pageSize.side + 3.3, y: y - step },
        { fill: bookColors.accent },
      );
    }
    writer.circle(pageSize.side + 4, y, 3, { fill: bookColors.accent });
    const line = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
    const yearStyle = { ...textStyles.section, color: bookColors.ink, size: 10.5 };
    writer.line(String(year), y + 3.5, yearStyle, { ...line, x: line.x + 18 });
    writer.line(text, y + 3.5, { ...textStyles.body, size: 10.5 }, { ...line, x: line.x + 56 });
    writer.line(age, y + 3.5, textStyles.label, { ...line, align: TextAlign.END });
    writer.skip(step);
  }
}
