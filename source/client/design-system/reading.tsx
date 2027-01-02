import type { ReactNode } from 'react';
import '#source/client/design-system/reading.css';

export enum ReadingLook {
  PLAIN = 'plain',
  SOFT = 'soft',
  WARNING = 'warning',
}

export const Reading = { Section, Text };

function Section(props: ReadingSectionProps): ReactNode {
  return (
    <section className="reading">
      {props.title.length === 0 ? null : <h3 className="reading-title">{props.title}</h3>}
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
