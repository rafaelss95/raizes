import type { ReactNode, Ref } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const TextCards = { Item: TextCard, Root: TextCardsRoot };
export const StepDots = { Item: StepDot, Root: StepDotsRoot };
export const RouteList = { Item: Route, Root: RouteListRoot };

export function MarkRow(props: PartProps): ReactNode {
  return <div className="question-mark">{props.children}</div>;
}

export function NoteLine(props: PartProps): ReactNode {
  return (
    <Words className="hint request-note" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

export function PromptText(props: PromptTextProps): ReactNode {
  return (
    <p className="agent-prompt" data-part="prompt" ref={props.reference}>
      {props.children}
    </p>
  );
}

export function SheetHeading(props: SheetHeadingProps): ReactNode {
  return (
    <div className="question-head">
      <Words className="question-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      {props.children}
    </div>
  );
}

function Route(props: RouteProps): ReactNode {
  return (
    <li>
      <Words tag={WordsTag.NAME}>{props.title}</Words>
      <Words tag={WordsTag.PARAGRAPH}>{props.place}</Words>
      {props.shelf.length === 0 ? null : <Words tag={WordsTag.PARAGRAPH}>{props.shelf}</Words>}
      <Words className="hint" tag={WordsTag.PARAGRAPH}>
        {props.reason}
      </Words>
    </li>
  );
}

function RouteListRoot(props: PartProps): ReactNode {
  return <ul className="question-routes">{props.children}</ul>;
}

function StepDot(props: StepDotProps): ReactNode {
  return (
    <li className="find-step" data-done={props.isDone}>
      <span>
        {props.label}
        {props.detail == null ? null : (
          <Words className="find-step-detail" tag={WordsTag.NOTE}>
            {props.detail}
          </Words>
        )}
      </span>
    </li>
  );
}

function StepDotsRoot(props: PartProps): ReactNode {
  return <ol className="find-steps">{props.children}</ol>;
}

function TextCard(props: PartProps): ReactNode {
  return <li className="question-text">{props.children}</li>;
}

function TextCardsRoot(props: PartProps): ReactNode {
  return <ul className="question-texts">{props.children}</ul>;
}

type PartProps = { children: ReactNode };

type PromptTextProps = { children: string; reference: Ref<HTMLParagraphElement> };

type RouteProps = { place: string; reason: string; shelf: string; title: string };

type SheetHeadingProps = { children?: ReactNode; title: string };

type StepDotProps = { detail?: string | undefined; isDone: boolean; label: string };
