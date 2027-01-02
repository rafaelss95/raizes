import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum CoupleMark {
  DASH = 'dash',
  RINGS = 'rings',
}

export function BranchButton(props: BranchButtonProps): ReactNode {
  const button = useStyleProperties<HTMLButtonElement>({ left: props.left, top: props.top });
  return (
    <button
      aria-description={props.description}
      aria-expanded={props.isOpen}
      aria-label={props.label}
      className={classNames(
        'bud',
        props.isOpen && 'open-state',
        props.isMini && 'mini',
        props.isAway && 'away',
      )}
      data-bud={props.name}
      ref={button}
      type="button"
    >
      <span aria-hidden="true" className="bud-sign">
        {props.sign}
      </span>
      {props.children}
    </button>
  );
}

export function CoupleSign(props: CoupleSignProps): ReactNode {
  const sign = useStyleProperties<HTMLButtonElement>({ left: props.left, top: props.top });
  return (
    <button
      aria-label={props.label}
      className={classNames(
        'union-sign',
        props.isMini && 'mini',
        props.isBetweenCards && 'between-cards',
        props.isAway && 'away',
      )}
      data-kin={props.kin}
      data-kind={props.kind}
      data-level={props.level}
      data-link={props.link}
      data-spouse={props.treeLevel}
      data-union={props.name}
      ref={sign}
      title={props.label}
      type="button"
    >
      <svg aria-hidden="true" className="union-sign-drawing" viewBox="0 6 24 12">
        <CoupleDrawing mark={props.mark} />
      </svg>
      {props.word == null ? null : <span className="union-word">{props.word}</span>}
    </button>
  );
}

export function LevelTag(props: LevelTagProps): ReactNode {
  const tag = useStyleProperties<HTMLSpanElement>({ left: props.left, top: props.top });
  return (
    <span
      aria-hidden="true"
      className={classNames('link-tag', props.isAway && 'away')}
      data-level={props.level}
      data-link-tag={props.name}
      ref={tag}
    >
      {props.children}
    </span>
  );
}

export function UnknownCard(props: UnknownCardProps): ReactNode {
  const card = useStyleProperties<HTMLButtonElement>({
    height: props.height,
    left: props.left,
    top: props.top,
    width: props.width,
  });
  return (
    <button
      aria-label={props.label}
      className={classNames('vacancy', props.isMini && 'mini', props.isAway && 'away')}
      data-suggest={props.name}
      ref={card}
      type="button"
    >
      <span className="vacancy-mark">?</span>
    </button>
  );
}

function CoupleDrawing({ mark }: CoupleDrawingProps): ReactNode {
  switch (mark) {
    case CoupleMark.DASH:
      return <path d="M4 12h16" strokeWidth="3" />;
    case CoupleMark.RINGS:
      return (
        <>
          <circle cx="8.500" cy="12" r="5" />
          <circle cx="15.500" cy="12" r="5" />
        </>
      );
  }
}

type BranchButtonDetails = {
  children: ReactNode;
  description: string | undefined;
  isOpen: boolean;
  sign: string;
};

type BranchButtonProps = BranchButtonDetails & TreeButton;

type CoupleDrawingProps = { mark: CoupleMark };

type CoupleSignDetails = {
  isBetweenCards: boolean;
  kin: string;
  kind: string;
  level: string | undefined;
  link: string;
  mark: CoupleMark;
  treeLevel: number;
  word: string | null;
};

type CoupleSignProps = CoupleSignDetails & TreeButton;

type LevelTagDetails = { children: string; level: string };

type LevelTagProps = LevelTagDetails & TreePlace;

type TreeButton = TreeButtonDetails & TreePlace;

type TreeButtonDetails = { isMini: boolean; label: string };

type TreePlace = { isAway: boolean; left: string; name: string; top: string };

type UnknownCardDetails = { height: string; width: string };

type UnknownCardProps = TreeButton & UnknownCardDetails;
