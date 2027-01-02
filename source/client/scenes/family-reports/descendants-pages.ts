import type { Descendant, DescendantFamily } from '#source/client/family/descendants';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type { DescendantsReport } from '#source/client/scenes/family-reports/report-types';
import { viewState } from '#source/client/app/view-state';
import { DescentState, ROOT_NUMBER, SAMPLE_NUMBER } from '#source/client/family/descendants';
import { personOf } from '#source/client/family/family-store';
import {
  bookColors,
  BookFont,
  printedPageSize,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { kinshipText } from '#source/client/scenes/book/person-pages';
import { writeCells } from '#source/client/scenes/family-reports/report-cells';
import { isInDirectLine, personLine } from '#source/client/scenes/family-reports/report-people';
import {
  childrenOfText,
  descendantsTexts,
  generationTitle,
  nameWithYears,
} from '#source/client/texts/family-reports-texts';
import { greatest } from '#source/domain/extremes';

const FAMILY_ROOM = 110;
const GENERATION_ROOM = 150;
const CONTENT_WIDTH_IN_POINTS = printedPageSize.width - printedPageSize.side - printedPageSize.side;
const gaps = { family: 6, generation: 12, parents: 2, people: 10, person: 5, summary: 6, title: 4 };
const numberColumn = { gap: 8, root: 18 };
const styles = {
  detail: { ...textStyles.label, lineHeight: 12, size: 9.5 },
  family: { ...textStyles.label, font: BookFont.ITALIC, lineHeight: 15, size: 10.5 },
  kinship: { ...textStyles.label, color: bookColors.accent, lineHeight: 12, size: 9.5 },
  name: { ...textStyles.body, font: BookFont.BOLD, lineHeight: 14, size: 11 },
  number: { ...textStyles.section, lineHeight: 14, size: 10.5 },
  warning: { ...textStyles.caption, color: bookColors.doubt, lineHeight: 12, size: 9.5 },
};

export async function descendantsPdf(report: DescendantsReport): Promise<Uint8Array> {
  const { generations, hasProbable, ids, summary, title } = report;
  const writer = await createdWriter(printedPageSize);
  writer.startPage();
  writer.write(title, { ...textStyles.heading, lineHeight: 26, size: 21 });
  writer.skip(gaps.title);
  writer.write(summary, textStyles.body);
  writer.skip(gaps.summary);
  writer.write(descendantsTexts.numbers(SAMPLE_NUMBER), textStyles.caption);
  if (hasProbable) {
    writer.write(descendantsTexts.probable, styles.warning);
  }
  writer.skip(gaps.people);
  for (const id of ids) {
    writePersonRow(
      writer,
      { firstNumber: null, id, number: ROOT_NUMBER, state: DescentState.FIRM },
      numberColumn.root,
    );
  }
  for (const [index, { families }] of generations.entries()) {
    writer.skip(gaps.generation);
    writer.room(GENERATION_ROOM);
    writer.write(generationTitle(index + 1), { ...textStyles.section, lineHeight: 20, size: 15 });
    writer.rule();
    writer.skip(gaps.title);
    for (const family of families) {
      writeFamily(writer, family);
    }
  }
  return writer.finish(title);
}

function writeFamily(
  writer: BookWriter,
  { children, number, otherId, parentId }: DescendantFamily,
): void {
  const names = [parentId, otherId ?? []].flat().map((id) => personOf(id).name);
  writer.skip(gaps.family);
  writer.room(FAMILY_ROOM);
  writer.write(childrenOfText(number, names), styles.family);
  writer.skip(gaps.parents);
  const widths = children.map((child) => writer.widthOf(child.number, styles.number));
  for (const child of children) {
    writePersonRow(writer, child, greatest(widths) + numberColumn.gap);
  }
}

function writePersonRow(writer: BookWriter, descendant: Descendant, numberWidth: number): void {
  const { details, name, warning, years } = personLine(descendant);
  const { id } = descendant;
  const kinship = isInDirectLine(id) ? kinshipText(viewState.rootId, id) : '';
  const { side } = printedPageSize;
  writeCells(writer, [
    {
      blocks: [{ style: styles.number, text: descendant.number }],
      place: { width: numberWidth, x: side },
    },
    {
      blocks: [
        { style: styles.name, text: nameWithYears(name, years) },
        details.map((text) => ({ style: styles.detail, text })),
        kinship.length === 0 ? [] : { style: styles.kinship, text: kinship },
        warning == null ? [] : { style: styles.warning, text: warning },
      ].flat(),
      place: { width: CONTENT_WIDTH_IN_POINTS - numberWidth, x: side + numberWidth },
    },
  ]);
  writer.skip(gaps.person);
}
