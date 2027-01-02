import type { ReactNode, RefObject } from 'react';
import '#source/client/design-system/map.css';

const PLAY_ICON = 'M2.500 1.500v9L10.500 6z';

export enum PillIcon {
  PLAY = 'play',
}

export function MapEmpty({ action, onPress, text }: MapEmptyProps): ReactNode {
  return (
    <div className="map-empty">
      <p>{text}</p>
      <button className="map-clear" onClick={onPress} type="button">
        {action}
      </button>
    </div>
  );
}

export function MapJumps({ children, label }: MapJumpsProps): ReactNode {
  return (
    <fieldset aria-label={label} className="map-jumps">
      {children}
    </fieldset>
  );
}

export function MapLists({ children }: MapListsProps): ReactNode {
  return <div className="map-lists">{children}</div>;
}

export function MapPill({ children, icon, onPress }: MapPillProps): ReactNode {
  return (
    <button className="map-pill" data-icon={icon} onClick={onPress} type="button">
      {icon == null ? null : (
        <svg aria-hidden="true" fill="currentColor" height="12" viewBox="0 0 12 12" width="12">
          <path d={PLAY_ICON} />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}

export function MapSurface({ children, reference }: MapSurfaceProps): ReactNode {
  return (
    <div className="map-surface" data-part="map-surface" ref={reference}>
      {children}
    </div>
  );
}

export function MapZoom({ children }: MapListsProps): ReactNode {
  return <div className="map-zoom">{children}</div>;
}

export function MapZoomButton({ label, onPress, sign }: MapZoomButtonProps): ReactNode {
  return (
    <button
      aria-label={label}
      className="button button-icon"
      data-label={label}
      onClick={onPress}
      type="button"
    >
      {sign}
    </button>
  );
}

type MapEmptyProps = { action: string; onPress: () => void; text: string };

type MapJumpsProps = { children: ReactNode; label: string };

type MapListsProps = { children: ReactNode };

type MapPillProps = { children: ReactNode; icon?: PillIcon; onPress: () => void };

type MapSurfaceProps = { children: ReactNode; reference: RefObject<HTMLDivElement | null> };

type MapZoomButtonProps = { label: string; onPress: () => void; sign: string };
