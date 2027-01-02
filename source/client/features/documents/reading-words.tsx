import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { ReadingRun } from '#source/client/scenes/documents/reading-texts';
import { personAddress } from '#source/client/app/page-address';
import { ReaderText } from '#source/client/design-system/reader-text';
import { GlossaryWord } from '#source/client/features/common/glossary-words';
import { groupedRuns } from '#source/client/scenes/documents/grouped-runs';

export function ReadingWords({ runs }: ReadingWordsProps): ReactNode {
  return groupedRuns(runs).map(({ entry, personId, runs: joined, start }) => {
    const words = <FoundWords runs={joined} />;
    if (personId != null) {
      return (
        <ReaderText.Person address={personAddress(personId)} id={personId} key={start}>
          {words}
        </ReaderText.Person>
      );
    }
    return (
      <Fragment key={start}>
        {entry == null ? words : <GlossaryWord entry={entry} text={words} />}
      </Fragment>
    );
  });
}

function FoundWords({ runs }: ReadingWordsProps): ReactNode {
  return runs.map(({ isClosest, isFound, start, text }) =>
    isFound ? (
      <ReaderText.FoundWord isClosest={isClosest} key={start}>
        {text}
      </ReaderText.FoundWord>
    ) : (
      <Fragment key={start}>{text}</Fragment>
    ),
  );
}

type ReadingWordsProps = { runs: ReadonlyArray<ReadingRun> };
