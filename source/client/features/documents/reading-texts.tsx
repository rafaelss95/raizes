import type { ReactNode } from 'react';
import { memo } from 'react';
import type { ReadingItem } from '#source/client/scenes/documents/reading-texts';
import type { ReadingView } from '#source/client/scenes/documents/reading-view';
import { ReaderText } from '#source/client/design-system/reader-text';
import { TextPart } from '#source/client/family/document-text';
import { ReadingWords } from '#source/client/features/documents/reading-words';
import { marksOf } from '#source/client/scenes/documents/reading-view';

const ReadingLine = memo(DrawnLine);
const ReadingSentence = memo(DrawnSentence);

export function OldText({ view }: ReadingTextProps): ReactNode {
  const marks = marksOf(view);
  return (
    <ReaderText.OldText>
      {view.texts[TextPart.TRANSCRIPTION].map((item, index) => (
        <ReadingLine item={item} key={item.id} marks={marks(item, index)} />
      ))}
    </ReaderText.OldText>
  );
}

export function Sentences({ part, view }: SentencesProps): ReactNode {
  const marks = marksOf(view);
  return view.texts[part].map((item) => (
    <ReadingSentence item={item} key={item.id} marks={marks(item)} />
  ));
}

export function TodayText({ view }: ReadingTextProps): ReactNode {
  return (
    <ReaderText.Today>
      <ReaderText.TodayText>
        <Sentences part={TextPart.TODAY} view={view} />
      </ReaderText.TodayText>
      <OldWords view={view} />
    </ReaderText.Today>
  );
}

function DrawnLine({ item, marks }: ReadingItemProps): ReactNode {
  return (
    <>
      <ReaderText.Line hasBreak={item.hasBreak} id={item.id} marks={marks}>
        <ReadingWords runs={item.runs} />
      </ReaderText.Line>
      {item.gap}
    </>
  );
}

function DrawnSentence({ item, marks }: ReadingItemProps): ReactNode {
  return (
    <>
      <ReaderText.Sentence id={item.id} isPlaced={item.places.length > 0} marks={marks}>
        <ReadingWords runs={item.runs} />
      </ReaderText.Sentence>
      {item.gap}
    </>
  );
}

function OldWords({ view }: ReadingTextProps): ReactNode {
  const { oldWords } = view.texts;
  return oldWords == null ? null : (
    <ReaderText.OldWords title={<ReadingWords runs={oldWords.title.runs} />}>
      {oldWords.words.map(({ meaning, term }) => (
        <ReaderText.OldWord
          key={term.id}
          meaning={<ReadingWords runs={meaning.runs} />}
          term={<ReadingWords runs={term.runs} />}
        />
      ))}
    </ReaderText.OldWords>
  );
}

type ReadingItemProps = { item: ReadingItem; marks: string };

type ReadingTextProps = { view: ReadingView };

type SentencesProps = { part: TextPart; view: ReadingView };
