import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function LetterSection(props: LetterSectionProps): ReactNode {
  return (
    <section className="question-section" data-part="letter-section">
      <Words className="question-section-title" tag={WordsTag.HEADING_3}>
        {props.letter}
      </Words>
      {props.children}
    </section>
  );
}

type LetterSectionProps = { children: ReactNode; letter: string };
