import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useEffect, useRef, useState } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/help-note.css';

const EDGE_IN_PIXELS = 12;
const collisionAvoidance = { align: 'shift', fallbackAxisSide: 'none', side: 'flip' } as const;
const wordElement = <span />;

function HelpNoteAction({ children, onPress }: HelpNoteLinkProps): ReactNode {
  return (
    <Popover.Close className="button" onClick={onPress}>
      {children}
    </Popover.Close>
  );
}

function HelpNoteButton({ children, label, mark }: HelpNoteButtonProps): ReactNode {
  return (
    <HelpNoteRoot
      label={label}
      note={children}
      trigger={
        <Popover.Trigger aria-label={label} className="help-button">
          {mark}
        </Popover.Trigger>
      }
    />
  );
}

function HelpNoteLink({ children, onPress }: HelpNoteLinkProps): ReactNode {
  return (
    <Popover.Close className="glossary-note-link" onClick={onPress}>
      {children}
    </Popover.Close>
  );
}

function HelpNoteRow({ children, text, textId }: HelpNoteRowProps): ReactNode {
  return (
    <span className="label-row">
      <span id={textId}>{text}</span>
      {children}
    </span>
  );
}

function HelpNoteTerms({ terms }: HelpNoteTermsProps): ReactNode {
  return (
    <ul className="help-note-list">
      {terms.map(({ meaning, term }) => (
        <li key={term}>
          <b>{term}</b> {meaning}
        </li>
      ))}
    </ul>
  );
}

function HelpNoteTitle({ children }: HelpNoteTitleProps): ReactNode {
  return (
    <Words className="glossary-note-word" tag={WordsTag.NAME}>
      {children}
    </Words>
  );
}

function HelpNoteWord({ children, label, word }: HelpNoteWordProps): ReactNode {
  return (
    <HelpNoteRoot
      label={label}
      note={children}
      trigger={
        <Popover.Trigger className="glossary-word" nativeButton={false} render={wordElement}>
          {word}
        </Popover.Trigger>
      }
    />
  );
}

function HelpNoteRoot({ label, note, trigger }: HelpNoteRootProps): ReactNode {
  const [opener, setOpener] = useState<Element | null>(null);
  const noteElement = useRef<HTMLDivElement>(null);
  useNoteClosing(opener, setOpener);
  return (
    <Popover.Root
      onOpenChange={(isOpen, { trigger: pressed }) => setOpener(isOpen ? (pressed ?? null) : null)}
      open={opener != null}
    >
      {trigger}
      <Popover.Portal>
        <Popover.Positioner
          align="start"
          className="help-place"
          collisionAvoidance={collisionAvoidance}
          collisionPadding={opener == null ? EDGE_IN_PIXELS : screenEdges()}
          positionMethod="fixed"
          sideOffset={6}
        >
          <Popover.Popup
            aria-label={label}
            className="help-note"
            data-part="help-note"
            data-scroll-area=""
            initialFocus={noteElement}
            ref={noteElement}
          >
            {note}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function isOutside(opener: Element): boolean {
  const { bottom, top } = opener.getBoundingClientRect();
  return !opener.isConnected || bottom < 0 || top > innerHeight;
}

function screenEdges(): ScreenEdges {
  const scrollbarWidth = innerWidth - document.documentElement.offsetWidth;
  return {
    bottom: EDGE_IN_PIXELS,
    left: EDGE_IN_PIXELS,
    right: EDGE_IN_PIXELS - scrollbarWidth,
    top: EDGE_IN_PIXELS,
  };
}

function useNoteClosing(opener: Element | null, onClose: (opener: null) => void): void {
  useEffect(() => {
    if (opener == null) {
      return;
    }
    const leaving = new AbortController();
    const { signal } = leaving;
    const close = (): void => onClose(null);
    const closeOutside = (): void => {
      if (isOutside(opener)) {
        close();
      }
    };
    const closeByEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        close();
      }
    };
    addEventListener('keydown', closeByEscape, { capture: true, signal });
    addEventListener('popstate', close, { signal });
    addEventListener('resize', closeOutside, { signal });
    addEventListener('scroll', closeOutside, { capture: true, passive: true, signal });
    return (): void => leaving.abort();
  }, [onClose, opener]);
}

export const HelpNote = {
  Action: HelpNoteAction,
  Button: HelpNoteButton,
  Link: HelpNoteLink,
  Row: HelpNoteRow,
  Terms: HelpNoteTerms,
  Title: HelpNoteTitle,
  Word: HelpNoteWord,
} as const;

type HelpNoteButtonProps = HelpNoteProps & NoteMark;

type HelpNoteLinkProps = { children: ReactNode; onPress: () => void };

type HelpNoteProps = { children: ReactNode; label: string };

type HelpNoteRootProps = { label: string; note: ReactNode; trigger: ReactNode };

type HelpNoteRowProps = { children: ReactNode; text: string; textId?: string | undefined };

type HelpNoteTerm = { meaning: string; term: string };

type HelpNoteTermsProps = { terms: ReadonlyArray<HelpNoteTerm> };

type HelpNoteTitleProps = { children: ReactNode };

type HelpNoteWordProps = HelpNoteProps & NotedWord;

type NoteMark = { mark: string };

type NotedWord = { word: ReactNode };

type ScreenEdges = { bottom: number; left: number; right: number; top: number };
