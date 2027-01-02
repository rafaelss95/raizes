import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { FactOrigin, FactValue } from '#source/client/panel/facts';
import type { ShownPlace } from '#source/client/panel/place-lines';
import {
  FactPlace,
  FactReason,
  FactSource,
  MarkedSource,
  QuietWords,
} from '#source/client/design-system/fact-parts';
import { PlaceLink } from '#source/client/design-system/place-link';
import { proofColor } from '#source/client/family/proof-color';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { LinkText } from '#source/client/features/common/source-text';
import { OriginLayout } from '#source/client/panel/facts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function FactOrigins({ origins }: FactOriginsProps): ReactNode {
  return origins.map((origin, index) => (
    <FactOriginText key={`${String(index)} ${origin.source?.text ?? ''}`} origin={origin} />
  ));
}

export function FactText({ value }: FactTextProps): ReactNode {
  const { after, before, origin, places, reason } = value;
  return (
    <>
      <GlossaryText>{before}</GlossaryText>
      {places.map((place, index) => (
        <Fragment key={place.mapLabel}>
          {index === 0 ? null : '; '}
          <FactPlace>
            <SheetPlace place={place} />
          </FactPlace>
        </Fragment>
      ))}
      {reason == null ? null : (
        <FactReason>
          <GlossaryText>{reason}</GlossaryText>
        </FactReason>
      )}
      <GlossaryText>{after}</GlossaryText>
      {origin == null ? null : (
        <>
          {' '}
          <QuietWords>
            <GlossaryText>{origin}</GlossaryText>
          </QuietWords>
        </>
      )}
    </>
  );
}

export function SheetPlace({ place }: SheetPlaceProps): ReactNode {
  return (
    <PlaceLink
      address={place.address}
      hint={panelCopy.openInMap}
      kind={place.kind}
      label={place.mapLabel}
      name={place.name}
      note={place.note}
    />
  );
}

function FactOriginText({ origin: { layout, proof, source } }: FactOriginProps): ReactNode {
  const text = source == null ? null : <LinkText link={source} />;
  switch (layout) {
    case OriginLayout.MARKED:
      return <MarkedSource color={proof == null ? null : proofColor(proof)}>{text}</MarkedSource>;
    case OriginLayout.PLAIN:
      return <FactSource>{text}</FactSource>;
  }
}

type FactOriginProps = { origin: FactOrigin };

type FactOriginsProps = { origins: ReadonlyArray<FactOrigin> };

type FactTextProps = { value: FactValue };

type SheetPlaceProps = { place: ShownPlace };
