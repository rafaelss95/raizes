import type { ReactNode } from 'react';
import { ForwardIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/fact-tile.css';

export function FactTile(props: FactTileProps): ReactNode {
  return (
    <button
      aria-label={props.description}
      className="fact-tile"
      onClick={props.onPress}
      type="button"
    >
      <small className="fact-tile-label">{props.label}</small>
      <b>{props.value}</b>
      <span className="fact-tile-place">
        <span>{props.place}</span>
        <span className="fact-tile-arrow">
          <ForwardIcon size={16} />
        </span>
      </span>
    </button>
  );
}

export function FactTiles(props: FactTilesProps): ReactNode {
  return <div className="fact-tiles">{props.children}</div>;
}

type FactTileProps = {
  description: string;
  label: string;
  onPress: () => void;
  place: string;
  value: string;
};

type FactTilesProps = { children: ReactNode };
