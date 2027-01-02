import type { ReactNode } from 'react';
import '#source/client/design-system/reading.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum ReadingLook {
  PLAIN = 'plain',
  SOFT = 'soft',
  WARNING = 'warning',
}

export const Reading = { Section, Text };

function Section(props: ReadingSectionProps): ReactNode {
  return (
    <section className="reading">
      {props.title.length === 0 ? null : (
        <Words className="reading-title" tag={WordsTag.HEADING_3}>
          {props.title}
        </Words>
      )}
      {props.children}
    </section>
  );
}

function Text(props: ReadingTextProps): ReactNode {
  return (
    <p className="reading-text" data-look={props.look ?? ReadingLook.PLAIN}>
      {props.children}
    </p>
  );
}

type ReadingSectionProps = { children: ReactNode; title: string };

type ReadingTextProps = { children: ReactNode; look?: ReadingLook | undefined };
