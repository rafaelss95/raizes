import type { TreeSummit } from '#source/client/scenes/book/book-tree';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { personOf } from '#source/client/family/family-store';
import {
  bookTreeHeight,
  writeBookTree,
  writeSummitPage,
} from '#source/client/scenes/book/book-tree';
import {
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { branchTitle } from '#source/client/texts/book-texts';

const branch = { gap: 14, step: 110 };
const titleStyle = { ...textStyles.section, size: 16 };

export async function writeBranches(
  { rest, writer }: BranchPress,
  summits: ReadonlyArray<TreeSummit>,
  pages = new Map<string, number>(),
): Promise<void> {
  for (const summit of summits) {
    const page = pages.get(summit.id);
    if (page == null) {
      await rest();
      await writeBranch({ rest, writer }, summit, pages);
    } else {
      writeSummitPage(writer, summit, page);
    }
  }
}

async function writeBranch(
  press: BranchPress,
  summit: TreeSummit,
  pages: Map<string, number>,
): Promise<void> {
  const { writer } = press;
  const { color, id } = summit;
  const title = branchTitle(personOf(id).name);
  const lines = writer.wrapped(title, titleStyle, CONTENT_WIDTH_IN_POINTS);
  const heading = lines.length * titleStyle.lineHeight + branch.gap;
  const height = heading + bookTreeHeight(id, branch.step);
  writer.room(height);
  pages.set(id, writer.pageNumber);
  writeSummitPage(writer, summit, writer.pageNumber);
  const { top } = writer;
  const centered = { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
  writer.write(title, titleStyle, centered);
  const tree = { color, rootId: id, step: branch.step, top: top + heading };
  const older = writeBookTree(writer, tree);
  writer.moveTo(top + height);
  await writeBranches(press, older, pages);
}

type BranchPress = { rest: () => Promise<void>; writer: BookWriter };
