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

const branch = { heading: 32, step: 110 };

export function writeBranches(writer: BookWriter, summits: ReadonlyArray<TreeSummit>): void {
  for (const summit of summits) {
    writeBranch(writer, summit);
  }
}

function writeBranch(writer: BookWriter, summit: TreeSummit): void {
  const { color, id } = summit;
  const height = branch.heading + bookTreeHeight(id, branch.step);
  writer.room(height);
  writeSummitPage(writer, summit, writer.pageNumber);
  const { top } = writer;
  writer.write(
    branchTitle(personOf(id).name),
    { ...textStyles.section, size: 16 },
    { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side },
  );
  const tree = { color, rootId: id, step: branch.step, top: top + branch.heading };
  const older = writeBookTree(writer, tree);
  writer.moveTo(top + height);
  writeBranches(writer, older);
}
