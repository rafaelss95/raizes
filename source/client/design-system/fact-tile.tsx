import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import '#source/client/design-system/fact-tile.css';
import { ForwardIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function FactTile(props: FactTileProps): ReactNode {
  return (
    <Pressable className="fact-tile" label={props.description} onPress={props.onPress}>
      <Words className="fact-tile-label" tag={WordsTag.NOTE}>
        {props.label}
      </Words>
      <Words tag={WordsTag.NAME}>{props.value}</Words>
      <span className="fact-tile-place">
        <span>{props.place}</span>
        <span className="fact-tile-arrow">
          <ForwardIcon size={16} />
        </span>
      </span>
    </Pressable>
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
