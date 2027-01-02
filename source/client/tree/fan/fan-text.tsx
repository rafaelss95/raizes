import type { ReactNode } from 'react';
import type { FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import { FanCurvedWords, FanPlace, FanWords } from '#source/client/design-system/tree/fan-shapes';
import { SerifCrossText } from '#source/client/features/common/cross-text';
import { clamp } from '#source/client/motion/easing';
import { pointAt } from '#source/client/tree/fan/fan-geometry';

const curvedSizes = [0, 16, 15, 14];
const flatSizes = [0, 17, 16, 14.5, 13, 11.5, 10];
const uprightSizes = [0, 15, 13, 12, 11, 10.5, 9];

export function CurvedText({ look }: FanTextProps): ReactNode {
  const { arc, fill, layout, name, sector, years } = look;
  const { index, middleAngle, ring } = sector;
  const inner = layout.radii[ring - 1] ?? 0;
  const outer = layout.radii[ring] ?? 0;
  const depth = outer - inner;
  const middle = (outer + inner) / 2;
  const room = arc - 12;
  const nameSize = Math.min(
    (curvedSizes[ring] ?? 0) * clamp(depth / 50, 1, 1.35),
    room / (name.length * 0.6),
    depth * 0.42,
  );
  const yearsSize = Math.min(nameSize * 0.82, room / (years.length * 0.54));
  const height = nameSize * 0.72 + 2.5 + nameSize * 0.3 + yearsSize * 0.72;
  const isAbove = Math.sin(middleAngle) < 0;
  const side = isAbove ? 1 : -1;
  return (
    <>
      <CurvedLine
        distance={middle + side * (height / 2) - side * (nameSize * 0.72)}
        fill={fill}
        id={`curve-name-${ring}-${index}`}
        layout={layout}
        line={name}
        sector={sector}
        size={nameSize}
        weight={600}
      />
      <CurvedLine
        distance={middle - side * (height / 2)}
        fill={fill}
        id={`curve-years-${ring}-${index}`}
        layout={layout}
        line={years}
        sector={sector}
        size={yearsSize}
        weight={400}
      />
    </>
  );
}

export function StraightText({ look }: FanTextProps): ReactNode {
  const { arc, fill, layout, name, sector, years } = look;
  const { ring, x, y } = sector;
  const depth = (layout.radii[ring] ?? 0) - (layout.radii[ring - 1] ?? 0) - 12;
  const hasYears = arc > 20;
  const isTight = arc <= 34;
  const sizes = layout.isUpright ? uprightSizes : flatSizes;
  const nameSize = Math.min(
    sizes[ring] ?? 0,
    depth / (name.length * 0.6),
    arc * (hasYears && isTight ? 0.4 : 0.72),
  );
  const yearsSize = Math.min(
    nameSize * 0.84,
    depth / (years.length * 0.54),
    isTight ? arc * 0.33 : 99,
  );
  const place = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${readableDegrees(sector)})`;
  return (
    <FanPlace place={place}>
      <WrittenText
        fill={fill}
        line={name}
        size={nameSize}
        weight={600}
        y={hasYears ? -1 : nameSize * 0.35}
      />
      {hasYears ? (
        <WrittenText fill={fill} line={years} size={yearsSize} weight={400} y={yearsSize + 2} />
      ) : null}
    </FanPlace>
  );
}

export function WrittenText({ fill, line, size, weight, y }: WrittenLine): ReactNode {
  return (
    <FanWords ink={fill} size={size.toFixed(1)} weight={weight} y={y.toFixed(1)}>
      <SerifCrossText text={line} />
    </FanWords>
  );
}

function readableDegrees({ middleAngle }: FanSector): string {
  const degrees = (middleAngle * 180) / Math.PI;
  return (degrees < -90.01 ? degrees + 180 : degrees).toFixed(1);
}

function CurvedLine(props: CurvedLineProps): ReactNode {
  const { distance, fill, id, layout, line, sector, size, weight } = props;
  const { endAngle, middleAngle, startAngle } = sector;
  const isAbove = Math.sin(middleAngle) < 0;
  const from = pointAt(layout, distance, isAbove ? startAngle : endAngle);
  const until = pointAt(layout, distance, isAbove ? endAngle : startAngle);
  const radius = distance.toFixed(1);
  return (
    <FanCurvedWords
      id={id}
      ink={fill}
      path={`M ${from.x.toFixed(1)} ${from.y.toFixed(1)} A ${radius} ${radius} 0 0 ${isAbove ? 1 : 0} ${until.x.toFixed(1)} ${until.y.toFixed(1)}`}
      size={size.toFixed(1)}
      weight={weight}
    >
      <SerifCrossText text={line} />
    </FanCurvedWords>
  );
}

type CurvedLineProps = {
  distance: number;
  fill: string;
  id: string;
  layout: FanShape;
  line: string;
  sector: FanSector;
  size: number;
  weight: number;
};

type FanText = {
  arc: number;
  fill: string;
  layout: FanShape;
  name: string;
  sector: FanSector;
  years: string;
};

type FanTextProps = { look: FanText };

type WrittenLine = { fill: string; line: string; size: number; weight: number; y: number };
