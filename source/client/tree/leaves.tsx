import type { ReactNode } from 'react';
import { memo } from 'react';
import type { SprayLook } from '#source/client/tree/canopy-foliage';
import type { LeafTileLook } from '#source/client/tree/leaf-merging';
import type { Nearness } from '#source/client/tree/scene-part';
import {
  LeafShapes,
  LeafStem,
  LeafTileFrame,
  MergedLeafShapes,
  SprayFrame,
} from '#source/client/design-system/tree/leaf-drawing';
import { mergedLeaves } from '#source/client/tree/leaf-merging';
import { drawnSpray } from '#source/client/tree/leaf-spray';
import { isAway } from '#source/client/tree/scene-part';
import { originOf } from '#source/client/tree/transform-origin';
import { treeInks } from '#source/client/tree/tree-ink';

const DEGREES_IN_HALF_TURN = 180;
const SprayContents = memo(ContentsOfSpray);
const TileContents = memo(ContentsOfTile);

export function LeafSpray({ look, nearness }: LeafSprayProps): ReactNode {
  return (
    <SprayFrame
      isAway={isAway(nearness)}
      origin={originOf(look)}
      seed={look.seed}
      treeLevel={look.level}
    >
      <SprayContents look={look} />
    </SprayFrame>
  );
}

export function LeafTile({ look, nearness }: LeafTileProps): ReactNode {
  return (
    <LeafTileFrame isAway={isAway(nearness)}>
      <TileContents look={look} />
    </LeafTileFrame>
  );
}

function ContentsOfSpray({ look }: SprayContentsProps): ReactNode {
  const { leaves, stemPath } = drawnSpray(look);
  const placed = leaves.map(({ direction, ink, size, x, y }) => {
    const degrees = ((direction * DEGREES_IN_HALF_TURN) / Math.PI).toFixed(0);
    const place = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${degrees}) scale(${size.toFixed(2)})`;
    return { ink, place };
  });
  return (
    <>
      <LeafStem ink={treeInks.limb} path={stemPath} />
      <LeafShapes leaves={placed} />
    </>
  );
}

function ContentsOfTile({ look }: TileContentsProps): ReactNode {
  const { leaves, stems, veins } = mergedLeaves(look.sprays);
  return (
    <>
      <LeafStem ink={treeInks.limb} path={stems} />
      <MergedLeafShapes leaves={leaves} veins={veins} />
    </>
  );
}

type LeafSprayProps = { look: SprayLook; nearness: Nearness };

type LeafTileProps = { look: LeafTileLook; nearness: Nearness };

type SprayContentsProps = { look: SprayLook };

type TileContentsProps = { look: LeafTileLook };
