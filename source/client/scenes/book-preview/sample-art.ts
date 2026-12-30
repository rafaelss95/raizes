import type { Branch } from '#source/client/family/family-types';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { firstName, initials, nameWithSurname } from '#source/client/family/names';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { brandTree } from '#source/client/scenes/book-film/brand-tree';
import { CoverFace } from '#source/client/scenes/book-film/cover-face';
import { TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import { drawSampleFan } from '#source/client/scenes/book-preview/sample-fan';
import {
  pageColors,
  MARGIN_IN_PIXELS,
  SamplePaper,
} from '#source/client/scenes/book-preview/sample-paper';
import { SampleName } from '#source/client/scenes/book-preview/samples';
import { traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { branchStory } from '#source/client/stories/branch-story';
import { replacedNames } from '#source/client/stories/story-names';
import { bookTexts, bookTitleLines, sampleTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const HANDWRITTEN_LINE_COUNT = 13;
const NAMES_ON_PAGE = 9;
const treeArea = { side: 156, x: 8, y: 54 };
const arts = {
  [SampleName.COVER]: coverArt,
  [SampleName.DOCUMENT]: paperArt(drawOldDocument),
  [SampleName.FAN]: paperArt(drawFan),
  [SampleName.INDEX]: paperArt(drawNames),
  [SampleName.PARENT]: paperArt(drawParent),
  [SampleName.PERSON]: paperArt((paper, { rootId }) => {
    drawPerson(paper, rootId);
  }),
  [SampleName.SECOND_STORY]: paperArt((paper) => {
    const [, second] = family().branches;
    drawStory(paper, second, 36);
  }),
  [SampleName.STORY]: paperArt((paper) => {
    paper.title(storiesTexts.title);
    drawStory(paper, family().branches.at(0), 66);
  }),
  [SampleName.TRANSCRIPTION]: paperArt(drawTranscription),
  [SampleName.TREE]: paperArt(drawTree),
} satisfies Record<SampleName, (look: SampleLook) => Sheet>;

export function coverArt({ fontFamily, rootId, scale }: SampleLook, ending = 0): Sheet {
  const titleLines = bookTitleLines(firstName(rootId));
  const cover = new CoverFace({ fontFamily, scale, titleLines }, brandTree());
  cover.draw(ending);
  return cover.sheet;
}

export function sampleArt(name: SampleName, look: SampleLook): Sheet {
  return arts[name](look);
}

function drawFan(paper: SamplePaper, { rootId }: SampleLook): void {
  paper.title(sampleTexts.fan);
  drawSampleFan(paper.sheet, rootId);
  paper.lines({ count: 6, seed: 'fan', y: 176 });
}

function drawNames(paper: SamplePaper): void {
  const names = family()
    .people.flatMap(({ id, isPlaceholder }) =>
      isPlaceholder === true ? [] : [nameWithSurname(id)],
    )
    .toSorted((one, other) => one.localeCompare(other));
  paper.title(sampleTexts.index);
  for (const [index, name] of names.slice(0, NAMES_ON_PAGE).entries()) {
    const y = 69 + index * 19.5;
    const x = bookPage.width - MARGIN_IN_PIXELS - 18;
    paper.write(name, { size: 13, width: 112, x: MARGIN_IN_PIXELS, y });
    paper.lines({ count: 1, seed: name, width: 32, x, y: y - 6 });
  }
}

function drawOldDocument({ sheet }: SamplePaper): void {
  const { context } = sheet;
  context.save();
  context.translate(bookPage.width / 2, bookPage.height / 2);
  context.rotate(-0.025);
  Object.assign(context, { fillStyle: pageColors.oldPaper, shadowBlur: 8, shadowColor: '#0006' });
  context.fillRect(-62, -98, 124, 196);
  Object.assign(context, { lineWidth: 1.4, shadowBlur: 0, strokeStyle: 'rgb(60 30 8/.75)' });
  for (let line = 0; line < HANDWRITTEN_LINE_COUNT; line += 1) {
    const y = -82 + line * 12.5;
    const end = line === HANDWRITTEN_LINE_COUNT - 1 ? 0 : 40 + seededNoise('hand-end', line) * 12;
    context.beginPath();
    context.moveTo(-50, y);
    for (let x = -48; x < end; x += 3.4) {
      const swing = (seededNoise(`hand-${String(line)}`, x) - 0.5) * 11;
      context.quadraticCurveTo(x, y + swing, x + 2, y);
    }
    context.stroke();
  }
  Object.assign(context, { lineWidth: 2.4, strokeStyle: 'rgb(140 34 24/.8)' });
  for (const radius of [16, 11]) {
    traceCircle(sheet, { radius, x: 34, y: 76 });
    context.stroke();
  }
  context.restore();
}

function drawParent(paper: SamplePaper, { rootId }: SampleLook): void {
  const { father, mother } = personOf(rootId);
  drawPerson(paper, [father, mother].find((id) => isKnownPerson(id)) ?? rootId);
}

function drawPerson(paper: SamplePaper, id: string): void {
  const { context } = paper.sheet;
  const middle = bookPage.width / 2;
  const { name } = personOf(id);
  Object.assign(context, { lineWidth: 2, strokeStyle: pageColors.accent });
  traceCircle(paper.sheet, { radius: 27, x: middle, y: 46 });
  context.stroke();
  const mark = { align: 'center', color: pageColors.accent, size: 20, x: middle, y: 53 } as const;
  paper.write(initials(name), mark);
  paper.write(nameWithSurname(id), { align: 'center', size: 16, weight: 600, x: middle, y: 97 });
  const sections = [bookTexts.life, bookTexts.parents, bookTexts.notes];
  for (const [index, section] of sections.entries()) {
    const y = 121 + index * 44;
    const heading = { color: pageColors.accent, size: 11.5, weight: 600, x: MARGIN_IN_PIXELS, y };
    paper.write(section, heading);
    paper.lines({ count: 3, seed: `${section}-${id}`, y: y + 7 });
  }
}

function drawStory(paper: SamplePaper, branch: Branch | undefined, y: number): void {
  if (branch == null) {
    return;
  }
  const { id, name } = branch;
  const heading = { color: pageColors.accent, size: 14, weight: 600, x: MARGIN_IN_PIXELS, y };
  paper.write(storiesTexts.branchName(name), heading);
  const story = branchStory(id).flatMap(({ paragraphs }) =>
    paragraphs.map((text) => replacedNames(text, (_id, personName) => personName)),
  );
  paper.paragraphs(story, y + 16);
}

function drawTranscription(paper: SamplePaper): void {
  const texts = [bookTexts.documentOriginal, bookTexts.documentNow];
  for (const [index, text] of texts.entries()) {
    const y = 34 + index * 112;
    const heading = { color: pageColors.accent, size: 14, weight: 600, x: MARGIN_IN_PIXELS, y };
    paper.write(text, heading);
    paper.lines({ count: 9, seed: text, y: y + 10 });
  }
}

function drawTree(paper: SamplePaper): void {
  const { context } = paper.sheet;
  const { leaves, limbs } = brandTree();
  paper.title(sampleTexts.tree);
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
  paper.lines({ count: 2, seed: 'tree', y: 222 });
}

function paperArt(
  draw: (paper: SamplePaper, look: SampleLook) => void,
): (look: SampleLook) => Sheet {
  return (look) => {
    const paper = new SamplePaper(look.fontFamily, look.scale);
    draw(paper, look);
    return paper.sheet;
  };
}

export type SampleLook = { fontFamily: string; rootId: string; scale: number };
