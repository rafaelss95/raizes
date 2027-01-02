import type { ReactNode } from 'react';

export enum SectionLook {
  PINNED = 'pinned',
  PLAIN = 'plain',
}

const classes = {
  [SectionLook.PINNED]: { section: 'question-section', title: 'question-section-title' },
  [SectionLook.PLAIN]: { section: 'suggestion-section', title: 'suggestion-section-title' },
} satisfies Record<SectionLook, SectionClasses>;

export function Section(props: SectionProps): ReactNode {
  const { section, title } = classes[props.look];
  return (
    <section className={section}>
      <h3 className={title}>
        {props.title}
        {props.count == null ? null : (
          <>
            {' '}
            <small className="question-count">{props.count}</small>
          </>
        )}
        {props.mark}
      </h3>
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
