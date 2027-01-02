import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum SectionLook {
  ANSWER = 'answer',
  CARDS = 'cards',
  PINNED = 'pinned',
  PLAIN = 'plain',
  REPORT = 'report',
  TODAY = 'today',
  TODAY_QUIET = 'today-quiet',
}

const classes = {
  [SectionLook.ANSWER]: { section: 'answer-section', title: 'answer-section-title' },
  [SectionLook.CARDS]: { section: 'note-card-section', title: 'note-card-section-title' },
  [SectionLook.PINNED]: { section: 'question-section', title: 'question-section-title' },
  [SectionLook.PLAIN]: { section: 'suggestion-section', title: 'suggestion-section-title' },
  [SectionLook.REPORT]: { section: 'report-section', title: 'report-heading' },
  [SectionLook.TODAY]: { section: 'today', title: 'today-title' },
  [SectionLook.TODAY_QUIET]: { section: 'quiet today', title: 'today-title' },
} satisfies Record<SectionLook, SectionClasses>;

export function Section(props: SectionProps): ReactNode {
  const { section, title } = classes[props.look];
  return (
    <section className={section}>
      <Words className={title} tag={WordsTag.HEADING_3}>
        {props.title}
        {props.count == null ? null : (
          <>
            {' '}
            <Words className="question-count" tag={WordsTag.NOTE}>
              {props.count}
            </Words>
          </>
        )}
        {props.mark}
      </Words>
      {props.children}
    </section>
  );
}

type SectionClasses = { section: string; title: string };

type SectionProps = {
  children: ReactNode;
  count?: number | undefined;
  look: SectionLook;
  mark?: ReactNode;
  title: string;
};
