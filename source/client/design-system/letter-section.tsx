import type { ReactNode } from 'react';

export function LetterSection(props: LetterSectionProps): ReactNode {
  return (
    <section className="question-section" data-part="letter-section">
      <h3 className="question-section-title">{props.letter}</h3>
      {props.children}
    </section>
  );
}

type LetterSectionProps = { children: ReactNode; letter: string };
