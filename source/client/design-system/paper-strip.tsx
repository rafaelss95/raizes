import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import '#source/client/design-system/paper-strip.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum PaperStripLook {
  FILM = 'film',
  SHEET = 'sheet',
}

const lookClasses = {
  [PaperStripLook.FILM]: 'paper-strip paper-strip-on-film',
  [PaperStripLook.SHEET]: 'paper-strip',
} satisfies Record<PaperStripLook, string>;

export function PaperStrip(props: PaperStripProps): ReactNode {
  return (
    <Pressable
      className={lookClasses[props.look]}
      label={props.label}
      onPress={props.onPress}
      part="paper-strip"
    >
      <span className="paper-strip-sheet">
        <img
          alt={props.description}
          className="paper-strip-picture"
          decoding="async"
          height={200}
          src={props.picture}
          width={640}
        />
      </span>
      <Words className="paper-strip-note" tag={WordsTag.NOTE}>
        {props.note}
      </Words>
    </Pressable>
  );
}

type PaperStripProps = StripPaper & StripPress;

type StripPaper = { description: string; note: string; picture: string };

type StripPress = { label: string; look: PaperStripLook; onPress: () => void };
