import type { TreeArea } from '#source/client/controls/drawer-space';
import type { CanopyItem, CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { ViewTransform } from '#source/client/tree/layout-store';
import { isPhone } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { isDirectRole } from '#source/client/tree/canopy-items';
import { cardSize, isLinesView } from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { greatest, least } from '#source/domain/extremes';

const EDGE_MARGIN_IN_PIXELS = 8;
const FOOTER_HEIGHT_IN_PIXELS = 64;

export function canopyFrame(layout: CanopyLayout, area: TreeArea): ViewTransform | null {
  const { placedPeople, vacancies } = layout;
  const root = placedPeople.find((placed) => placed.role === PersonRole.ROOT);
  if (root == null) {
    return null;
  }
  const directPeople = placedPeople.filter((placed) => isDirectRole(placed.role));
  const { bottom, left, right, top } = boundsOf([vacancies, directPeople].flat());
  const below = spaceBelow(area);
  const wholeScale = Math.min(
    (area.width - EDGE_MARGIN_IN_PIXELS) / (right - left),
    (area.height - below - EDGE_MARGIN_IN_PIXELS) / (bottom - top),
  );
  const scale = Math.min(
    1.1 * textScale(),
    Math.max(wholeScale, (isPhone() ? 0.84 : 0.8) * textScale()),
  );
  const isWhole = (right - left) * scale <= area.width;
  const hasDescendants = placedPeople.some((placed) => placed.role === PersonRole.DESCENDANT);
  const base = hasDescendants ? area.height * 0.55 : area.height - below;
  return {
    scale,
    x: area.width / 2 - (isWhole ? ((left + right) / 2) * scale : root.x * scale),
    y: base - (root.y + cardSize.height) * scale,
  };
}

export function frameWithItems(
  items: ReadonlyArray<CanopyItem>,
  reference: PlacedPerson,
  area: TreeArea,
  current: ViewTransform,
): ViewTransform {
  const { bottom, left, right, top } = boundsOf(items);
  const height = area.height - FOOTER_HEIGHT_IN_PIXELS - EDGE_MARGIN_IN_PIXELS;
  const width = area.width - EDGE_MARGIN_IN_PIXELS * 2;
  const scale = Math.max(
    Math.min(current.scale, width / (right - left), height / (bottom - top)),
    Math.min(current.scale, (isPhone() ? 0.8 : 0.7) * textScale()),
  );
  const center = { x: area.width / 2, y: area.height / 2 };
  const x = center.x - ((center.x - current.x) / current.scale) * scale;
  const y = center.y - ((center.y - current.y) / current.scale) * scale;
  return {
    scale,
    x: adjusted({
      current: x,
      end: right,
      preferred: reference.x,
      scale,
      size: width,
      start: left,
    }),
    y: adjusted({
      current: y,
      end: bottom,
      preferred: reference.y + 70,
      scale,
      size: height,
      start: top,
    }),
  };
}

function adjusted({ current, end, preferred, scale, size, start }: Span): number {
  if ((end - start) * scale <= size) {
    return Math.min(
      EDGE_MARGIN_IN_PIXELS + size - end * scale,
      Math.max(EDGE_MARGIN_IN_PIXELS - start * scale, current),
    );
  }
  const point = EDGE_MARGIN_IN_PIXELS + size / 2 - preferred * scale;
  const gap = size / 2 - 60;
  const target = EDGE_MARGIN_IN_PIXELS + size / 2 - ((start + end) / 2) * scale;
  return Math.max(point - gap, Math.min(point + gap, target));
}

function boundsOf(items: ReadonlyArray<CanopyItem>): ItemBounds {
  return {
    bottom: greatest(items.map((item) => item.y + item.height)),
    left: least(items.map((item) => item.x - item.width / 2)),
    right: greatest(items.map((item) => item.x + item.width / 2)),
    top: least(items.map((item) => item.y)) - 36,
  };
}

function spaceBelow({ isCovered }: TreeArea): number {
  if (isCovered) {
    return 26;
  } else if (isLinesView()) {
    return 76;
  }
  return isPhone() ? 104 : 96;
}

type ItemBounds = { bottom: number; left: number; right: number; top: number };

type Span = {
  current: number;
  end: number;
  preferred: number;
  scale: number;
  size: number;
  start: number;
};
