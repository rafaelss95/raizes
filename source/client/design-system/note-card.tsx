import type { ReactNode } from 'react';
import '#source/client/design-system/note-card.css';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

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
      <Words className="note-card-title" tag={WordsTag.HEADING_4}>
        {title}
      </Words>
      <NoteLabel text={subtitle ?? ''} />
      {text.length === 0 ? null : (
        <Words className="note-card-text" tag={WordsTag.PARAGRAPH}>
          {text}
        </Words>
      )}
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
  return (
    <Words className="note-card-introduction" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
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
  return props.text.length === 0 ? null : (
    <Words className="note-card-label" tag={WordsTag.PARAGRAPH}>
      {props.text}
    </Words>
  );
}

function NoteLink({ link }: NoteLinkProps): ReactNode {
  const { address, label, menuTarget, text } = link;
  return address == null ? (
    <Pressable className="note-card-link" label={label} onPress={() => link.onPress()}>
      {text}
    </Pressable>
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
      <Words className="note-card-section-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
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
