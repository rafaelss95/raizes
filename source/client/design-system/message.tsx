import type { ReactNode } from 'react';
import { ClipIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum MessageTone {
  ACCENT = 'accent',
  QUIET = 'quiet',
  WAITING = 'waiting',
}

export enum MessageLook {
  ACTION = 'action',
  ASKED = 'asked',
  BODY = 'body',
}

const lookClasses = {
  [MessageLook.ACTION]: 'suggestion-action',
  [MessageLook.ASKED]: 'suggestion-asked',
  [MessageLook.BODY]: 'suggestion-text',
} satisfies Record<MessageLook, string>;

export function AttachedFile(props: AttachedFileProps): ReactNode {
  return (
    <a
      aria-label={props.label}
      className="suggestion-file"
      data-file={props.name}
      href={props.address}
    >
      {props.picture == null ? null : (
        <img alt="" className="suggestion-picture" loading="lazy" src={props.picture} />
      )}
      {props.children}
    </a>
  );
}

export function ClipText(props: ClipTextProps): ReactNode {
  return (
    <span className="suggestion-clip">
      <ClipIcon />
      {props.children}
    </span>
  );
}

export function MessageAuthor(props: MessageAuthorProps): ReactNode {
  return (
    <div className="suggestion-author">
      <MessageLetters letters={props.letters} />
      <div>
        <Words tag={WordsTag.NAME}>{props.name}</Words>
        <Words className="suggestion-moment" tag={WordsTag.NOTE}>
          {props.moment}
        </Words>
      </div>
    </div>
  );
}

export function MessageLetters(props: MessageLettersProps): ReactNode {
  return (
    <span aria-hidden="true" className="suggestion-avatar">
      {props.letters}
    </span>
  );
}

export function MessageSection(props: MessageSectionProps): ReactNode {
  return (
    <section className="suggestion-section">
      <Words className="suggestion-section-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      {props.children}
    </section>
  );
}

export function MessageStatus(props: MessageStatusProps): ReactNode {
  return (
    <span className="suggestion-status" data-tone={props.tone}>
      {props.children}
    </span>
  );
}

export function MessageText(props: MessageTextProps): ReactNode {
  return (
    <Words className={lookClasses[props.look]} tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

type AttachedFileProps = {
  address: string;
  children: ReactNode;
  label: string;
  name: string;
  picture: string | null;
};

type ClipTextProps = { children: ReactNode };

type MessageAuthorProps = { letters: string; moment: string; name: string };

type MessageLettersProps = { letters: string };

type MessageSectionProps = { children: ReactNode; title: string };

type MessageStatusProps = { children: string; tone: MessageTone };

type MessageTextProps = { children: string; look: MessageLook };
