import type { ReactNode } from 'react';
import { AvatarPhoto } from '#source/client/design-system/avatar';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum CardLineKind {
  GIVEN_NAME = 'given-name',
  KINSHIP = 'kinship',
  SURNAME = 'surname',
  YEARS = 'years',
}

export function CardAvatar({ children, color, letters, photo }: CardAvatarProps): ReactNode {
  const avatar = useStyleProperties<HTMLDivElement>({ '--color': color ?? '' });
  return (
    <div className="avatar" data-part="avatar" ref={avatar}>
      {letters}
      {photo == null ? null : <AvatarPhoto address={photo} />}
      {children}
    </div>
  );
}

export function CardFlag({ isProbable, picture, state, title }: CardFlagProps): ReactNode {
  return (
    <span
      aria-hidden="true"
      className={isProbable ? 'card-flag probable' : 'card-flag'}
      data-part="card-flag"
      title={title}
    >
      {isProbable ? (
        <span className="card-flag-frame">
          <img alt="" className="card-flag-faded" src={picture} />
        </span>
      ) : (
        <img alt="" className="card-flag-picture" src={picture} />
      )}
      {state == null ? null : <span className="card-flag-state">{state}</span>}
    </span>
  );
}

export function CardLine({ children, kind, width }: CardLineProps): ReactNode {
  const line = useStyleProperties<HTMLDivElement>({ '--text-width': width ?? '' });
  return (
    <div className={kind} ref={line}>
      {children}
    </div>
  );
}

export function FactDot({ color, title }: FactDotProps): ReactNode {
  const dot = useStyleProperties<HTMLSpanElement>({ background: color ?? '' });
  return (
    <span
      className={color == null ? 'fact-dot mixed' : 'fact-dot'}
      data-part="fact-dot"
      ref={dot}
      title={title}
    />
  );
}

export function FiliationMark({ state }: FiliationMarkProps): ReactNode {
  return (
    <span
      aria-hidden="true"
      className="filiation-mark filiation-mark-on-line"
      data-filiation={state}
      data-part="filiation-mark"
    />
  );
}

export function GivenName({ children, twoLineWidth, width }: GivenNameProps): ReactNode {
  const name = useStyleProperties<HTMLDivElement>({
    '--text-width': width,
    '--two-line-width': twoLineWidth,
  });
  return (
    <div className="given-name" ref={name}>
      {children}
    </div>
  );
}

export function MissingSurname({ children }: CardTextProps): ReactNode {
  return (
    <div className="missing-surname" data-part="missing-surname">
      {children}
    </div>
  );
}

export function NewcomerBadge({ children }: CardTextProps): ReactNode {
  return (
    <span aria-hidden="true" className="newcomer-badge" data-part="newcomer-badge">
      {children}
    </span>
  );
}

export function NewcomerDot(): ReactNode {
  return <span aria-hidden="true" className="newcomer-dot" data-part="newcomer-dot" />;
}

export function RepeatedBadge({ children }: CardTextProps): ReactNode {
  return (
    <span aria-hidden="true" className="repeated-badge" data-part="repeated-badge">
      {children}
    </span>
  );
}

export function YearsText({ children }: YearsTextProps): ReactNode {
  return <span>{children}</span>;
}

type CardAvatarProps = {
  children?: ReactNode;
  color?: string;
  letters: string;
  photo: string | null;
};

type CardFlagProps = { isProbable: boolean; picture: string; state: string | null; title: string };

type CardLineProps = { children: ReactNode; kind: CardLineKind; width?: string };

type CardTextProps = { children: string };

type FactDotProps = { color: string | null; title: string };

type FiliationMarkProps = { state: string };

type GivenNameDetails = { twoLineWidth: string; width: string };

type GivenNameProps = CardTextProps & GivenNameDetails;

type YearsTextProps = { children: ReactNode };
