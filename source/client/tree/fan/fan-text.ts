import type { FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import { clamp } from '#source/client/motion/easing';
import { withSerifCross } from '#source/client/page/cross-icon';
import { pointAt } from '#source/client/tree/fan/fan-geometry';

const curvedSizes = [0, 16, 15, 14];
const flatSizes = [0, 17, 16, 14.5, 13, 11.5, 10];
const uprightSizes = [0, 15, 13, 12, 11, 10.5, 9];

export function curvedTextHtml({ arc, fill, layout, name, sector, years }: FanText): string {
  const { index, middleAngle, ring } = sector;
  const inner = layout.radius[ring - 1] ?? 0;
  const outer = layout.radius[ring] ?? 0;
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
  const curve = (line: CurvedLine): string => curvedLineHtml(layout, sector, line);
  const nameHtml = curve({
    distance: middle + side * (height / 2) - side * (nameSize * 0.72),
    fill,
    id: `curve-name-${ring}-${index}`,
    line: name,
    size: nameSize,
    weight: 600,
  });
  const yearsHtml = curve({
    distance: middle - side * (height / 2),
    fill,
    id: `curve-years-${ring}-${index}`,
    line: years,
    size: yearsSize,
    weight: 400,
  });
  return `${nameHtml}${yearsHtml}`;
}

export function straightTextHtml({ arc, fill, layout, name, sector, years }: FanText): string {
  const { ring, x, y } = sector;
  const depth = (layout.radius[ring] ?? 0) - (layout.radius[ring - 1] ?? 0) - 12;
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
  const nameHtml = writtenText({
    fill,
    line: name,
    size: nameSize,
    weight: 600,
    y: hasYears ? -1 : nameSize * 0.35,
  });
  const yearsHtml = hasYears
    ? writtenText({ fill, line: years, size: yearsSize, weight: 400, y: yearsSize + 2 })
    : '';
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${readableDegrees(sector)})">${nameHtml}${yearsHtml}</g>`;
}

export function writtenText({ fill, line, size, weight, y }: WrittenLine): string {
  return `<text y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" font-weight="${weight}" fill="${fill}" text-anchor="middle">${withSerifCross(line)}</text>`;
}

function readableDegrees({ middleAngle }: FanSector): string {
  const degrees = (middleAngle * 180) / Math.PI;
  return (degrees < -90.01 ? degrees + 180 : degrees).toFixed(1);
}

function curvedLineHtml(
  layout: FanShape,
  { endAngle, middleAngle, startAngle }: FanSector,
  { distance, fill, id, line, size, weight }: CurvedLine,
): string {
  const isAbove = Math.sin(middleAngle) < 0;
  const from = pointAt(layout, distance, isAbove ? startAngle : endAngle);
  const until = pointAt(layout, distance, isAbove ? endAngle : startAngle);
  const radius = distance.toFixed(1);
  return `<defs><path id="${id}" d="M ${from.x.toFixed(1)} ${from.y.toFixed(1)} A ${radius} ${radius} 0 0 ${isAbove ? 1 : 0} ${until.x.toFixed(1)} ${until.y.toFixed(1)}"/></defs><text font-size="${size.toFixed(1)}" font-weight="${weight}" fill="${fill}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${withSerifCross(line)}</textPath></text>`;
}

type CurvedLine = {
  distance: number;
  fill: string;
  id: string;
  line: string;
  size: number;
  weight: number;
};

export type FanText = {
  arc: number;
  fill: string;
  layout: FanShape;
  name: string;
  sector: FanSector;
  years: string;
};

type WrittenLine = { fill: string; line: string; size: number; weight: number; y: number };
