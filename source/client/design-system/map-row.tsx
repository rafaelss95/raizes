import type { ReactNode } from 'react';
import { ForwardIcon } from '#source/client/design-system/icon';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum MapTagLook {
  DOUBT = 'doubt',
  PLAIN = 'plain',
}

export function MapHeading({ children }: MapTextProps): ReactNode {
  return (
    <Words className="map-sheet-heading" tag={WordsTag.HEADING_3}>
      {children}
    </Words>
  );
}

export function MapMoment({ children, place }: MapMomentProps): ReactNode {
  return (
    <span className="map-event">
      {children}
      {place.length === 0 ? null : (
        <Words className="map-event-place map-row-detail" tag={WordsTag.NOTE}>
          {place}
        </Words>
      )}
    </span>
  );
}

export function MapNote({ children }: MapTextProps): ReactNode {
  return (
    <Words className="map-sheet-note" tag={WordsTag.PARAGRAPH}>
      {children}
    </Words>
  );
}

export function MapNotice({ children }: MapTextProps): ReactNode {
  return (
    <Words className="map-event-place map-row-detail" part="map-notice" tag={WordsTag.NOTE}>
      {children}
    </Words>
  );
}

export function MapRow({ children, color, detail, name, number, onPress }: MapRowProps): ReactNode {
  const reference = useStyleProperties<HTMLButtonElement>({ '--pin-color': color });
  return (
    <button className="map-row" onClick={onPress} ref={reference} type="button">
      {number == null ? (
        <span className="map-dot" />
      ) : (
        <span className="map-stop-number">{number}</span>
      )}
      <span className="map-row-text">
        <strong className="map-row-name">{name}</strong>
        {detail.length === 0 ? null : (
          <Words className="map-row-detail" tag={WordsTag.NOTE}>
            {detail}
          </Words>
        )}
        {children}
      </span>
      <span className="map-row-arrow">
        <ForwardIcon size={16} weight={1.7} />
      </span>
    </button>
  );
}

export function MapTag({ children, look }: MapTagProps): ReactNode {
  return (
    <>
      {' '}
      <span className="map-tag" data-look={look}>
        {children}
      </span>
    </>
  );
}

type MapMomentProps = { children: ReactNode; place: string };

type MapRowProps = {
  children?: ReactNode;
  color: string;
  detail: string;
  name: ReactNode;
  number?: number;
  onPress: () => void;
};

type MapTagProps = { children: ReactNode; look: MapTagLook };

type MapTextProps = { children: ReactNode };
