import type { ReactNode } from 'react';

export function MinimapCard(props: MinimapCardProps): ReactNode {
  return (
    <rect
      className="minimap-card"
      data-family-side={props.familySide}
      height={props.height}
      width={props.width}
      x={props.x}
      y={props.y}
    />
  );
}

export function MinimapTrunk({ path }: MinimapTrunkProps): ReactNode {
  return <path className="minimap-trunk" d={path} />;
}

type MinimapCardProps = { familySide: string; height: number; width: number; x: number; y: number };

type MinimapTrunkProps = { path: string };
