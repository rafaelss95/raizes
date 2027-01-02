import type { ReactNode } from 'react';
import type { ScenePart } from '#source/client/tree/scene-part';
import type { NearnessByKey, WorldLook } from '#source/client/tree/world-look';
import { LEAF_ID, LeafDefinition, LeafGroup } from '#source/client/design-system/tree/leaf-drawing';
import { GroupFrame } from '#source/client/design-system/tree/tree-drawing';
import { isLinesView } from '#source/client/tree/canopy-measures';
import { DirectUnionLine, KinLinePaths, UnionLine } from '#source/client/tree/couple-signs';
import { LeafSpray, LeafTile } from '#source/client/tree/leaves';
import { LimbPath, LinkLine } from '#source/client/tree/limb-path';
import { isWaiting } from '#source/client/tree/scene-part';
import { lineInks } from '#source/client/tree/tree-ink';
import { Trunk } from '#source/client/tree/trunk';
import { LimbLight, limbLight, nearnessOf } from '#source/client/tree/world-look';

const canopyFrame = { fill: 'var(--paper)', radius: 4, stroke: 'var(--plaque-border)' };
const linesFrame = { fill: 'var(--surface)', radius: 16, stroke: lineInks.faint };

export function TreeDrawing({ look }: TreeDrawingProps): ReactNode {
  return isLinesView() ? <LinesDrawing look={look} /> : <CanopyDrawing look={look} />;
}

function CanopyDrawing({ look }: TreeDrawingProps): ReactNode {
  const { litIds, nearnessByKey, scene } = look;
  const limbs = drawnParts(scene.limbs, nearnessByKey).map(({ key, look: limb }) => ({
    key,
    light: limbLight(litIds, limb.limb),
    limb,
  }));
  return (
    <>
      <LeafDefinition id={LEAF_ID} />
      <LeafGroup>
        {drawnParts(scene.tiles, nearnessByKey).map(({ key, look: tile }) => (
          <LeafTile key={key} look={tile} nearness={nearnessOf(nearnessByKey, key)} />
        ))}
        {drawnParts(scene.sprays, nearnessByKey).map(({ key, look: spray }) => (
          <LeafSpray key={key} look={spray} nearness={nearnessOf(nearnessByKey, key)} />
        ))}
      </LeafGroup>
      <ClusterFrames frame={canopyFrame} look={look} />
      {drawnParts(scene.unions, nearnessByKey).map(({ key, look: union }) => (
        <UnionLine key={key} look={union} nearness={nearnessOf(nearnessByKey, key)} />
      ))}
      <KinLines look={look} />
      {scene.trunk == null ? null : <Trunk look={scene.trunk} />}
      {limbs
        .toSorted((one, other) => Number(isLit(one)) - Number(isLit(other)))
        .map(({ key, light, limb }) => (
          <LimbPath key={key} light={light} look={limb} nearness={nearnessOf(nearnessByKey, key)} />
        ))}
    </>
  );
}

function ClusterFrames({ frame, look }: ClusterFramesProps): ReactNode {
  const boxes = look.scene.boxes.filter(({ isFrameless }) => isLinesView() || !isFrameless);
  return boxes.map(({ height, ownerId, width, x, y }) => (
    <GroupFrame
      fill={frame.fill}
      height={height}
      key={`${ownerId} ${x} ${y}`}
      radius={frame.radius}
      stroke={frame.stroke}
      width={width}
      x={x - width / 2}
      y={y}
    />
  ));
}

function isLit({ light }: LightedLimb): boolean {
  return light === LimbLight.LIT;
}

function KinLines({ look }: TreeDrawingProps): ReactNode {
  return look.scene.kinLines.map((line) => (
    <KinLinePaths key={`${line.union.firstId} ${line.union.secondId} ${line.left}`} look={line} />
  ));
}

function LinesDrawing({ look }: TreeDrawingProps): ReactNode {
  const { litIds, nearnessByKey, scene } = look;
  return (
    <>
      <ClusterFrames frame={linesFrame} look={look} />
      {drawnParts(scene.links, nearnessByKey).map(({ key, look: link }) => (
        <LinkLine
          key={key}
          light={limbLight(litIds, link)}
          look={link}
          nearness={nearnessOf(nearnessByKey, key)}
        />
      ))}
      {drawnParts(scene.unions, nearnessByKey).map(({ key, look: union }) => (
        <DirectUnionLine key={key} look={union} nearness={nearnessOf(nearnessByKey, key)} />
      ))}
      <KinLines look={look} />
    </>
  );
}

function drawnParts<T extends object>(
  parts: ReadonlyArray<ScenePart<T>>,
  nearnessByKey: NearnessByKey,
): ReadonlyArray<ScenePart<T>> {
  return parts.filter(({ key }) => !isWaiting(nearnessOf(nearnessByKey, key)));
}

type ClusterFramesProps = { frame: typeof canopyFrame; look: WorldLook };

type LightedLimb = { light: LimbLight };

type TreeDrawingProps = { look: WorldLook };
