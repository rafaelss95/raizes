import type { ReactNode } from 'react';
import type { MapPicture } from '#source/client/scenes/map/map-picture';
import { MapRouteLine, MapScaleBar, MapWordLabel } from '#source/client/design-system/map-drawing';

export function MapMarks({ picture }: MapMarksProps): ReactNode {
  const { routes, scale, words } = picture;
  return (
    <>
      {words.map(({ look, size, text, x, y }) => (
        <MapWordLabel key={`${look} ${text}`} look={look} size={size} text={text} x={x} y={y} />
      ))}
      {routes.map(({ arrow, color, dash, key, line, opacity, width }) => (
        <MapRouteLine
          arrow={arrow}
          color={color}
          dash={dash}
          key={key}
          line={line}
          opacity={opacity}
          width={width}
        />
      ))}
      {scale == null ? null : (
        <MapScaleBar text={scale.text} width={scale.width} x={scale.x} y={scale.y} />
      )}
    </>
  );
}

type MapMarksProps = { picture: MapPicture };
