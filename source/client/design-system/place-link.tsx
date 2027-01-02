import type { ReactNode } from 'react';
import { MapPin } from '#source/client/design-system/sheet-marks';
import '#source/client/design-system/place-link.css';

export function PlaceGroup(props: PlaceGroupProps): ReactNode {
  return (
    <div className="place-group">
      <PlaceKind kind={props.kind} />
      <ul className="place-list">{props.children}</ul>
    </div>
  );
}

export function PlaceItem(props: PlacesProps): ReactNode {
  return <li>{props.children}</li>;
}

export function PlaceLink(props: PlaceLinkProps): ReactNode {
  return (
    <a
      aria-label={props.label}
      className="place"
      data-label={props.hint}
      href={props.address}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MapPin />
      <span className="place-text">
        <PlaceKind kind={props.kind} />
        <span className="place-name">{props.name}</span>
        {props.note}
      </span>
    </a>
  );
}

export function Places(props: PlacesProps): ReactNode {
  return <div className="places">{props.children}</div>;
}

function PlaceKind({ kind }: PlaceKindProps): ReactNode {
  return kind == null ? null : (
    <>
      <span className="kind">{kind}:</span>{' '}
    </>
  );
}

type PlaceGroupProps = { children: ReactNode; kind: ReactNode };

type PlaceKindProps = { kind: ReactNode };

type PlaceLinkProps = {
  address: string;
  hint: string;
  kind: string | null;
  label: string;
  name: string;
  note: string;
};

type PlacesProps = { children: ReactNode };
