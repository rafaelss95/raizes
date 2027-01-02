import type { ReactNode, Ref } from 'react';

export const TextCards = { Item: TextCard, Root: TextCardsRoot };
export const StepDots = { Item: StepDot, Root: StepDotsRoot };
export const RouteList = { Item: Route, Root: RouteListRoot };

export function MarkRow(props: PartProps): ReactNode {
  return <div className="question-mark">{props.children}</div>;
}

export function NoteLine(props: PartProps): ReactNode {
  return <p className="hint request-note">{props.children}</p>;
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
      <h3 className="question-title">{props.title}</h3>
      {props.children}
    </div>
  );
}

function Route(props: RouteProps): ReactNode {
  return (
    <li>
      <b>{props.title}</b>
      <p>{props.place}</p>
      {props.shelf.length === 0 ? null : <p>{props.shelf}</p>}
      <p className="hint">{props.reason}</p>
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
        {props.detail == null ? null : <small className="find-step-detail">{props.detail}</small>}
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
