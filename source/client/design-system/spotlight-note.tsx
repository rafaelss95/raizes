import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { div as Moving } from 'motion/react-m';
import type { NotePlace } from '#source/client/design-system/spotlight-placement';
import { Pressable } from '#source/client/design-system/button';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { Words, WordsTag } from '#source/client/design-system/typography';

const atOnce = { duration: 0 } as const;
const hidden = { opacity: 0, y: 8 } as const;
const shown = { opacity: 1, y: 0 } as const;
const moving = { '--pointer': atOnce, left: atOnce, top: atOnce } as const;
const hiding = { ...moving, opacity: atOnce, y: atOnce } as const;
const showing = {
  ...moving,
  opacity: { duration: 0.24, ease: gentleEasing },
  y: { duration: 0.34, ease: smoothEasing },
} as const;

export function SpotlightNote({ content, isReady, note, place }: SpotlightNoteProps): ReactNode {
  const { count, label, next, onNext, onSkip, skip, text, title } = content;
  return (
    <Dialog.Popup
      aria-label={label}
      aria-modal
      className="spotlight-note"
      data-ready={isReady ? '' : undefined}
      data-side={place?.side}
      initialFocus={note}
      ref={note}
      render={
        <Moving
          animate={{ ...(isReady ? shown : hidden), ...positionOf(place) }}
          initial={hidden}
          transition={isReady ? showing : hiding}
        />
      }
    >
      <div aria-live="polite">
        <Words className="spotlight-count" tag={WordsTag.PARAGRAPH}>
          {count}
        </Words>
        <h2 className="spotlight-title">{title}</h2>
        <Words className="spotlight-text" tag={WordsTag.PARAGRAPH}>
          {text}
        </Words>
      </div>
      <div className="spotlight-actions">
        {skip == null ? null : (
          <Pressable className="button spotlight-button" onPress={onSkip}>
            {skip}
          </Pressable>
        )}
        <Pressable className="button primary spotlight-button" onPress={onNext}>
          {next}
        </Pressable>
      </div>
    </Dialog.Popup>
  );
}

function positionOf(place: NotePlace | null): NotePosition | null {
  return place == null
    ? null
    : {
        '--pointer': `${String(Math.round(place.pointer))}px`,
        left: Math.round(place.left),
        top: Math.round(place.top),
      };
}

type NoteActions = { next: string; onNext: () => void; onSkip: () => void; skip: string | null };

type NotePosition = { '--pointer': string; left: number; top: number };

type NoteTexts = { count: string; label: string; text: string; title: string };

export type SpotlightContent = NoteActions & NoteTexts;

type SpotlightNoteProps = {
  content: SpotlightContent;
  isReady: boolean;
  note: RefObject<HTMLDivElement | null>;
  place: NotePlace | null;
};
