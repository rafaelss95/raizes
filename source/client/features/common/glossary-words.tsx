import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { GlossaryPiece } from '#source/client/glossary/glossary-pieces';
import { pageAction } from '#source/client/app/page-actions';
import { HelpNote } from '#source/client/design-system/help-note';
import { Paragraph } from '#source/client/design-system/typography';
import { glossaryTexts } from '#source/client/texts/glossary-texts';

export function GlossaryWords({ pieces }: GlossaryWordsProps): ReactNode {
  return placedPieces(pieces).map(({ entry, start, text }) => (
    <Fragment key={start}>
      {entry == null ? text : <GlossaryWord entry={entry} text={text} />}
    </Fragment>
  ));
}

export function GlossaryWord({ entry: { id, meaning, word }, text }: GlossaryWordProps): ReactNode {
  return (
    <HelpNote.Word label={word} word={text}>
      <HelpNote.Title>{word}</HelpNote.Title>
      <Paragraph>{meaning}</Paragraph>
      <HelpNote.Link onPress={() => pageAction('openGlossary')(id)}>
        {glossaryTexts.openGlossary}
      </HelpNote.Link>
    </HelpNote.Word>
  );
}

function placedPieces(pieces: ReadonlyArray<GlossaryPiece>): ReadonlyArray<PlacedPiece> {
  let length = 0;
  return pieces.map((piece) => {
    const start = length;
    length += piece.text.length;
    return { ...piece, start };
  });
}

type GlossaryWordProps = { entry: GlossaryEntry; text: ReactNode };

type GlossaryWordsProps = { pieces: ReadonlyArray<GlossaryPiece> };

type PieceStart = { start: number };

type PlacedPiece = GlossaryPiece & PieceStart;
