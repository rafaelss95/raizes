import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum BandParity {
  EVEN = 'even',
  ODD = 'odd',
}

export function BandLabel(props: BandLabelProps): ReactNode {
  const label = useStyleProperties<HTMLDivElement>(placeOf(props));
  return (
    <div
      className="generation-label"
      data-parity={props.parity}
      data-part="generation-label"
      data-progress={props.progress}
      ref={label}
    >
      <span className="generation-label-text">
        <BandTitle farName={props.farName} name={props.name} />
        {props.years == null ? null : (
          <>
            {' '}
            <small className="generation-years">{props.years}</small>
          </>
        )}
      </span>
      {props.children}
    </div>
  );
}

export function BandProof({ children, share }: BandProofProps): ReactNode {
  const proof = useStyleProperties<HTMLSpanElement>({ '--proven': share });
  return (
    <span className="generation-proof" data-part="generation-proof" ref={proof}>
      {children}
    </span>
  );
}

export function BandStripe(props: BandPlace): ReactNode {
  const stripe = useStyleProperties<HTMLElement>(placeOf(props));
  return <i className="generation-stripe" ref={stripe} />;
}

function BandTitle({ farName, name }: BandTitleProps): ReactNode {
  return farName === name ? (
    <b className="generation-name">{name}</b>
  ) : (
    <>
      <b className="generation-name near-name">{name}</b>
      <b className="far-name generation-name">{farName}</b>
    </>
  );
}

function placeOf({ height, top }: BandPlace): Readonly<Record<string, string>> {
  return { '--band-height': height, '--band-top': top };
}

type BandLabelDetails = {
  children: ReactNode;
  parity: BandParity;
  progress: number | undefined;
  years: string | null;
};

type BandLabelProps = BandLabelDetails & BandPlace & BandTitleProps;

type BandPlace = { height: string; top: string };

type BandProofProps = { children: string; share: string };

type BandTitleProps = { farName: string; name: string };
