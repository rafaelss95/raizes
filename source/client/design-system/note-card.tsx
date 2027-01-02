import type { ReactNode } from 'react';
import '#source/client/design-system/note-card.css';

export enum NoteCardLook {
  LARGE = 'large',
  USUAL = 'usual',
}

export const NoteCards = { Introduction, Root, Section };

export function NoteCard(props: NoteCardProps): ReactNode {
  const { label, links, paragraphs = [], subtitle, text, title, warnings } = props;
  return (
    <article className="note-card">
      <NoteLabel text={label} />
      <h4 className="note-card-title">{title}</h4>
      <NoteLabel text={subtitle ?? ''} />
      {text.length === 0 ? null : <p className="note-card-text">{text}</p>}
      {paragraphs.map((paragraph) => (
        <p className="note-card-account" key={paragraph}>
          {paragraph}
        </p>
      ))}
      {warnings.map((warning) => (
        <p className="note-card-warning" key={warning}>
          {warning}
        </p>
      ))}
      {links.length === 0 ? null : (
        <div className="note-card-links">
          {links.map((row) => (
            <LinkRow key={row.label} row={row} />
          ))}
        </div>
      )}
    </article>
  );
}

function Introduction(props: ChildrenProps): ReactNode {
  return <p className="note-card-introduction">{props.children}</p>;
}

function LinkRow({ row: { label, links } }: LinkRowProps): ReactNode {
  return (
    <>
      {label.length === 0 ? null : <span className="note-card-links-label">{label}</span>}
      <div className="note-card-links-list">
        {links.map((link) => (
          <NoteLink key={`${link.address ?? ''} ${link.key}`} link={link} />
        ))}
      </div>
    </>
  );
}

function NoteLabel(props: NoteLabelProps): ReactNode {
  return props.text.length === 0 ? null : <p className="note-card-label">{props.text}</p>;
}

function NoteLink({ link }: NoteLinkProps): ReactNode {
  const { address, label, menuTarget, text } = link;
  return address == null ? (
    <button
      aria-label={label}
      className="note-card-link"
      onClick={() => link.onPress()}
      type="button"
    >
      {text}
    </button>
  ) : (
    <a
      className="note-card-link"
      data-menu-target={menuTarget}
      href={address}
      onClick={(event) => {
        event.preventDefault();
        link.onPress();
      }}
    >
      {text}
    </a>
  );
}

function Root(props: NoteCardsProps): ReactNode {
  return (
    <div className="note-cards" data-look={props.look ?? NoteCardLook.USUAL}>
      {props.children}
    </div>
  );
}

function Section(props: NoteSectionProps): ReactNode {
  return (
    <section className="note-card-section">
      <h3 className="note-card-section-title">{props.title}</h3>
      <Root>{props.children}</Root>
    </section>
  );
}

type ChildrenProps = { children: ReactNode };

type LinkRowProps = { row: NoteCardLinkRow };

type NoteCardContent = {
  label: string;
  paragraphs?: ReadonlyArray<string> | undefined;
  subtitle?: string | undefined;
  text: string;
  title: string;
};

export type NoteCardLink = {
  address?: string | undefined;
  key: string;
  label?: string | undefined;
  menuTarget?: string | undefined;
  onPress: () => void;
  text: string;
};

type NoteCardLinkRow = { label: string; links: ReadonlyArray<NoteCardLink> };

type NoteCardNotes = { links: ReadonlyArray<NoteCardLinkRow>; warnings: ReadonlyArray<string> };

type NoteCardProps = NoteCardContent & NoteCardNotes;

type NoteCardsProps = { children: ReactNode; look?: NoteCardLook | undefined };

type NoteLabelProps = { text: string };

type NoteLinkProps = { link: NoteCardLink };

type NoteSectionProps = { children: ReactNode; title: string };
