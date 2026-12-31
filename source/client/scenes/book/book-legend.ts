import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { Proof } from '#source/client/family/family-types';
import { proofText } from '#source/client/panel/facts';
import { bookProofColor } from '#source/client/scenes/book/book-people';
import {
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';

const legendProofs = [Proof.CERTIFICATE, Proof.INDEXED, Proof.FAMILY] as const;

export function writeLegend(writer: BookWriter): void {
  writer.skip(14);
  writer.write(bookTexts.legend, textStyles.section);
  for (const proof of legendProofs) {
    writer.circle(pageSize.side + 4, writer.top + 8, 3, { fill: bookProofColor(proof) });
    writer.write(proofText(proof), textStyles.body, {
      width: CONTENT_WIDTH_IN_POINTS - 16,
      x: pageSize.side + 16,
    });
  }
}
