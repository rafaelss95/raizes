import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { ForwardIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum FileButtonLook {
  PLAIN = 'plain',
  PRIMARY = 'primary',
}

export enum ReviewPartLook {
  ASKING = 'asking',
  NOTE = 'note',
  USUAL = 'usual',
}

const fileClasses = {
  [FileButtonLook.PLAIN]: 'button field-label review-file',
  [FileButtonLook.PRIMARY]: 'button field-label primary review-file',
} satisfies Record<FileButtonLook, string>;
const partClasses = {
  [ReviewPartLook.ASKING]: 'review-part review-part-doubts',
  [ReviewPartLook.NOTE]: 'review-part review-part-note',
  [ReviewPartLook.USUAL]: 'review-part',
} satisfies Record<ReviewPartLook, string>;

export function FileButton(props: FileButtonProps): ReactNode {
  return (
    <label className={fileClasses[props.look]}>
      {props.children}
      <input
        accept={props.kinds}
        className="review-file-input"
        onChange={({ currentTarget }) => {
          const [file] = currentTarget.files ?? [];
          if (file != null) {
            props.onChoose(file);
          }
        }}
        type="file"
      />
    </label>
  );
}

export function PersonFold(props: PersonFoldProps): ReactNode {
  return (
    <details className="review-person" data-state={props.state}>
      <summary className="review-summary">
        <span aria-hidden="true" className="review-initials">
          {props.letters}
        </span>
        <span>
          <Words className="review-line" tag={WordsTag.NAME}>
            {props.name}
          </Words>
          <ReviewNote>{props.role}</ReviewNote>
        </span>
        <span className="review-state">{props.stateText}</span>
        <span className="review-chevron">
          <ForwardIcon size={16} />
        </span>
      </summary>
      {props.facts.map((fact) => (
        <p className="review-fact" key={fact}>
          {fact}
        </p>
      ))}
      {props.children}
    </details>
  );
}

export function ReviewDoubts(props: ReviewChildrenProps): ReactNode {
  return <ul className="review-doubts">{props.children}</ul>;
}

export function ReviewDoubt(props: ReviewChildrenProps): ReactNode {
  return <li className="review-doubt">{props.children}</li>;
}

export function ReviewLine(props: ReviewTextProps): ReactNode {
  return <span className="review-line">{props.children}</span>;
}

export function ReviewNote(props: ReviewTextProps): ReactNode {
  return (
    <Words className="review-line review-note" tag={WordsTag.NOTE}>
      {props.children}
    </Words>
  );
}

export function ReviewPart(props: ReviewPartProps): ReactNode {
  return (
    <section className={partClasses[props.look ?? ReviewPartLook.USUAL]} data-part={props.part}>
      {props.title == null ? null : (
        <Words className="review-heading" tag={WordsTag.HEADING_3}>
          {props.title}
        </Words>
      )}
      {props.children}
    </section>
  );
}

export function ReviewPeople(props: ReviewChildrenProps): ReactNode {
  return <div>{props.children}</div>;
}

export function ReviewProblem(props: ReviewTextProps): ReactNode {
  return (
    <Words className="review-problem" role="alert" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

export function ReviewTitle(props: ReviewTitleProps): ReactNode {
  return (
    <>
      <Words className="review-document" tag={WordsTag.NAME}>
        {props.title}
      </Words>
      <Words className="review-note" tag={WordsTag.NOTE}>
        {props.note}
      </Words>
    </>
  );
}

export function TickCard(props: TickCardProps): ReactNode {
  return (
    <li className="review-change" data-chosen={props.isChosen ? '' : undefined}>
      <label className="field-label review-choice">
        <input
          checked={props.isChosen}
          className="review-tick"
          disabled={props.isLocked}
          onChange={({ currentTarget }) => props.onChange(currentTarget.checked)}
          type="checkbox"
        />
        <span>
          <Words className="review-line" tag={WordsTag.NAME}>
            {props.title}
          </Words>
          {props.children}
        </span>
      </label>
      <Pressable className="review-quote" onPress={props.onPressQuote}>
        {props.quote}
      </Pressable>
    </li>
  );
}

export function TickCards(props: ReviewChildrenProps): ReactNode {
  return <ul className="review-changes">{props.children}</ul>;
}

type FileButtonProps = {
  children: string;
  kinds: string;
  look: FileButtonLook;
  onChoose: (file: File) => void;
};

type PersonFoldProps = {
  children: ReactNode;
  facts: ReadonlyArray<string>;
  letters: string;
  name: string;
  role: string;
  state: string;
  stateText: string;
};

type ReviewChildrenProps = { children: ReactNode };

type ReviewPartProps = {
  children: ReactNode;
  look?: ReviewPartLook | undefined;
  part?: string | undefined;
  title?: string | undefined;
};

type ReviewTextProps = { children: string };

type ReviewTitleProps = { note: string; title: string };

type TickCardProps = {
  children: ReactNode;
  isChosen: boolean;
  isLocked: boolean;
  onChange: (isChosen: boolean) => void;
  onPressQuote: () => void;
  quote: string;
  title: string;
};
