import type { Branch } from '#source/client/family/family-types';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { initials, nameWithSurname } from '#source/client/family/names';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { brandTree } from '#source/client/scenes/book-film/brand-tree';
import { TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import { drawSampleFan } from '#source/client/scenes/book-preview/sample-fan';
import {
  pageColors,
  MARGIN_IN_PIXELS,
  SamplePaper,
} from '#source/client/scenes/book-preview/sample-paper';
import { BookPart } from '#source/client/scenes/book/book-types';
import { traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { branchStory } from '#source/client/stories/branch-story';
import { replacedNames } from '#source/client/stories/story-names';
import { bookTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const HANDWRITTEN_LINE_COUNT = 15;
const NAMES_ON_PAGE = 13;
const treeArea = { side: 140, x: 16, y: 56 };

export function samplePages(part: BookPart, look: SampleLook): SamplePages {
  const left = new SamplePaper(look.fontFamily, look.scale);
  const right = new SamplePaper(look.fontFamily, look.scale);
  switch (part) {
    case BookPart.DOCUMENTS:
      drawOldDocument(left);
      drawTranscription(right);
      break;
    case BookPart.INDEX:
      drawNames(left, right);
      break;
    case BookPart.PEOPLE: {
      const { father, mother } = personOf(look.rootId);
      drawPerson(left, look.rootId);
      drawPerson(right, [father, mother].find((id) => isKnownPerson(id)) ?? look.rootId);
      break;
    }
    case BookPart.STORIES:
      drawStories(left, right);
      break;
    case BookPart.TREE:
      drawTree(left);
      right.title(bookTexts.fanTitle);
      drawSampleFan(right.sheet, look.rootId);
      right.lines({ count: 4, seed: 'fan', y: 200 });
      break;
  }
  return { left: left.sheet, right: right.sheet };
}

function drawNames(left: SamplePaper, right: SamplePaper): void {
  const names = family()
    .people.flatMap(({ id, isPlaceholder }) =>
      isPlaceholder === true ? [] : [nameWithSurname(id)],
    )
    .toSorted((one, other) => one.localeCompare(other));
  left.title(bookTexts.index);
  for (const [index, name] of names.slice(0, NAMES_ON_PAGE * 2).entries()) {
    const isOnLeft = index < NAMES_ON_PAGE;
    const paper = isOnLeft ? left : right;
    const y = 58 + (index % NAMES_ON_PAGE) * 13.5;
    paper.write(name, { size: 8.5, x: MARGIN_IN_PIXELS, y });
    paper.lines({
      count: 1,
      seed: name,
      width: 16,
      x: bookPage.width - MARGIN_IN_PIXELS - 9,
      y: y - 4,
    });
  }
}

function drawOldDocument({ sheet }: SamplePaper): void {
  const { context } = sheet;
  context.save();
  context.translate(bookPage.width / 2, bookPage.height / 2);
  context.rotate(-0.025);
  Object.assign(context, { fillStyle: pageColors.oldPaper, shadowBlur: 8, shadowColor: '#0006' });
  context.fillRect(-62, -98, 124, 196);
  Object.assign(context, { lineWidth: 0.9, shadowBlur: 0, strokeStyle: 'rgb(60 30 8/.75)' });
  for (let line = 0; line < HANDWRITTEN_LINE_COUNT; line += 1) {
    const y = -78 + line * 10;
    const end = line === HANDWRITTEN_LINE_COUNT - 1 ? 0 : 40 + seededNoise('hand-end', line) * 12;
    context.beginPath();
    context.moveTo(-50, y);
    for (let x = -48; x < end; x += 2.5) {
      const swing = (seededNoise(`hand-${String(line)}`, x) - 0.5) * 7;
      context.quadraticCurveTo(x, y + swing, x + 1.6, y);
    }
    context.stroke();
  }
  Object.assign(context, { lineWidth: 1.4, strokeStyle: 'rgb(140 34 24/.7)' });
  for (const radius of [13, 9]) {
    traceCircle(sheet, { radius, x: 34, y: 76 });
    context.stroke();
  }
  context.restore();
}

function drawPerson(paper: SamplePaper, id: string): void {
  const { context } = paper.sheet;
  const middle = bookPage.width / 2;
  const { name } = personOf(id);
  Object.assign(context, { lineWidth: 1.2, strokeStyle: pageColors.accent });
  traceCircle(paper.sheet, { radius: 19, x: middle, y: 42 });
  context.stroke();
  const mark = { align: 'center', color: pageColors.accent, size: 14, x: middle, y: 47 } as const;
  paper.write(initials(name), mark);
  paper.write(nameWithSurname(id), { align: 'center', size: 13, weight: 600, x: middle, y: 82 });
  const sections = [bookTexts.life, bookTexts.parents, bookTexts.notes];
  for (const [index, section] of sections.entries()) {
    const y = 104 + index * 47;
    const heading = { color: pageColors.accent, size: 9.5, weight: 600, x: MARGIN_IN_PIXELS, y };
    paper.write(section, heading);
    paper.lines({ count: 4, seed: `${section}-${id}`, y: y + 6 });
  }
}

function drawStories(left: SamplePaper, right: SamplePaper): void {
  left.title(storiesTexts.title);
  const [first, second] = family().branches;
  if (first != null) {
    drawStory(left, first, 60);
  }
  if (second != null) {
    drawStory(right, second, 34);
  }
}

function drawStory(paper: SamplePaper, { id, name }: Branch, y: number): void {
  const heading = { color: pageColors.accent, size: 11, weight: 600, x: MARGIN_IN_PIXELS, y };
  paper.write(storiesTexts.branchName(name), heading);
  const story = branchStory(id).flatMap(({ paragraphs }) =>
    paragraphs.map((text) => replacedNames(text, (_id, personName) => personName)),
  );
  paper.paragraphs(story, y + 15);
}

function drawTranscription(paper: SamplePaper): void {
  paper.write(bookTexts.documentOriginal, {
    color: pageColors.accent,
    size: 11,
    weight: 600,
    x: MARGIN_IN_PIXELS,
    y: 34,
  });
  paper.lines({ count: 11, seed: 'original', y: 44 });
  paper.write(bookTexts.documentNow, {
    color: pageColors.accent,
    size: 11,
    weight: 600,
    x: MARGIN_IN_PIXELS,
    y: 144,
  });
  paper.lines({ count: 11, seed: 'now', y: 154 });
}

function drawTree(paper: SamplePaper): void {
  const { context } = paper.sheet;
  const { leaves, limbs } = brandTree();
  paper.title(bookTexts.tree);
  context.save();
  context.translate(treeArea.x, treeArea.y);
  context.scale(treeArea.side / TREE_SIDE, treeArea.side / TREE_SIDE);
  context.fillStyle = '#6d4523';
  context.fill(limbs);
  for (const { index, path } of leaves) {
    context.fillStyle = seededNoise('leaf-tone', index) < 0.5 ? '#3f7148' : '#6b9a5c';
    context.fill(path);
  }
  context.restore();
  paper.lines({ count: 4, seed: 'tree', y: 210 });
}

type SampleLook = { fontFamily: string; rootId: string; scale: number };

export type SamplePages = { left: Sheet; right: Sheet };
