import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useEffect, useRef, useState } from 'react';
import { panelCopy } from '#source/client/texts/panel-texts';
import '#source/client/design-system/help-note.css';

const collisionAvoidance = { align: 'shift', fallbackAxisSide: 'none', side: 'flip' } as const;
const screenEdges = { bottom: 12, left: 12, right: 12, top: 12 } as const;
const wordElement = <span />;

function HelpNoteButton({ children, label }: HelpNoteProps): ReactNode {
  const name = panelCopy.helpWith(label);
  return (
    <HelpNoteRoot
      label={name}
      note={children}
      trigger={
        <Popover.Trigger aria-label={name} className="help-button">
          {panelCopy.questionMark}
        </Popover.Trigger>
      }
    />
  );
}

function HelpNoteLabel({ children, label, text }: HelpNoteLabelProps): ReactNode {
  return (
    <span className="label-row">
      <span>{text ?? label}</span>
      <HelpNoteButton label={label}>{children}</HelpNoteButton>
    </span>
  );
}

function HelpNoteLink({ children, onPress }: HelpNoteLinkProps): ReactNode {
  return (
    <Popover.Close className="glossary-note-link" onClick={onPress}>
      {children}
    </Popover.Close>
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
  useEffect(() => {
    if (opener == null) {
      return;
    }
    const leaving = new AbortController();
    const { signal } = leaving;
    const close = (): void => setOpener(null);
    const closeOutside = (): void => {
      if (isOutside(opener)) {
        close();
      }
    };
    addEventListener('popstate', close, { signal });
    addEventListener('resize', closeOutside, { signal });
    addEventListener('scroll', closeOutside, { capture: true, passive: true, signal });
    return (): void => leaving.abort();
  }, [opener]);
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
          collisionPadding={screenEdges}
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

export const HelpNote = {
  Button: HelpNoteButton,
  Label: HelpNoteLabel,
  Link: HelpNoteLink,
  Word: HelpNoteWord,
} as const;

type HelpNoteLabelProps = HelpNoteProps & LabelText;

type HelpNoteLinkProps = { children: ReactNode; onPress: () => void };

type HelpNoteProps = { children: ReactNode; label: string };

type HelpNoteRootProps = { label: string; note: ReactNode; trigger: ReactNode };

type HelpNoteWordProps = HelpNoteProps & NotedWord;

type LabelText = { text?: string };

type NotedWord = { word: string };
