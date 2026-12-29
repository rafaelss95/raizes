import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const BARK_PATH =
  'M380 706C398 652 372 606 388 548M397 716C408 664 392 622 404 560M416 712C424 676 408 628 424 566M432 700C436 664 422 640 436 590M372 690C382 660 370 632 376 600M404 500C396 470 408 440 402 400M440 520C452 480 470 468 486 440';
const BUNCH_COUNT = 12;
const BOX = 'viewBox="0 0 800 800"';
const crown = { reach: 460, x: 400, y: 560 };
const layers = [
  { firstShare: 0.04, name: 'back', place: 'translate(772 26) scale(-0.93 0.93)', seed: 3 },
  { firstShare: 0.1, name: 'middle', place: 'rotate(9 400 330)', seed: 5 },
  { firstShare: 0.16, name: 'front', place: 'translate(0 0)', seed: 8 },
] as const;
const START_PATTERN = /^M(?<x>[\d.]+),(?<y>[\d.]+)/u;
const tones = ['deep', 'golden', 'light', 'plain', 'plain'] as const;
const TURN = 0.618;

export function growingTreeHtml(): string {
  const leaves = brandPaths('.foliage');
  const [back = '', middle = '', front = ''] = layers.map((layer) => leavesHtml(layer, leaves));
  return `<div class="growing-tree">${back}${middle}${limbsHtml()}${front}</div>`;
}

export function growTree(tree: HTMLElement, share: number): void {
  for (const bunch of tree.querySelectorAll<SVGElement>('[data-from]')) {
    bunch.dataset.grown = String((numberOrNull(bunch.dataset.from ?? '') ?? 0) <= share);
  }
}

function brandPaths(part: string): ReadonlyArray<string> {
  const paths = document.querySelectorAll(`#brand-tree ${part} path`);
  return [...paths].map((path) => path.getAttribute('d') ?? '');
}

function bunchHtml(
  { firstShare, place }: Layer,
  paths: ReadonlyArray<string>,
  index: number,
): string {
  const from = firstShare + (index / BUNCH_COUNT) * (1 - firstShare);
  return `<svg class="tree-bunch" data-from="${from.toFixed(3)}" ${BOX}><g transform="${place}">${paths.join('')}</g></svg>`;
}

function bunchOf(path: string, index: number): number {
  const { x = '', y = '' } = START_PATTERN.exec(path)?.groups ?? {};
  const across = (numberOrNull(x) ?? 0) - crown.x;
  const up = (numberOrNull(y) ?? 0) - crown.y;
  const distance = Math.min(Math.hypot(across, up) / crown.reach, 1);
  const order = distance * 0.75 + ((index * TURN) % 1) * 0.25;
  return Math.min(Math.floor(order * BUNCH_COUNT), BUNCH_COUNT - 1);
}

function leavesHtml(layer: Layer, leaves: ReadonlyArray<string>): string {
  const bunches = Array.from({ length: BUNCH_COUNT }, (): string[] => []);
  for (const [index, path] of leaves.entries()) {
    const tone = tones[(index * layer.seed) % tones.length] ?? 'plain';
    bunches[bunchOf(path, index)]?.push(
      `<path class="tree-leaf" data-tone="${tone}" d="${path}"/>`,
    );
  }
  const html = bunches.map((paths, index) => bunchHtml(layer, paths, index));
  return `<div class="tree-leaves" data-layer="${layer.name}">${html.join('')}</div>`;
}

function limbsHtml(): string {
  const path = brandPaths('.trunk').join('');
  return `<svg class="tree-limbs" ${BOX}><defs><clipPath id="tree-bark"><path d="${path}"/></clipPath></defs><path class="tree-shade" d="${path}"/><g clip-path="url(#tree-bark)"><path class="tree-wood" transform="translate(-5 -2)" d="${path}"/><path class="tree-light" transform="translate(-13 -5)" d="${path}"/><path class="tree-grain" d="${BARK_PATH}"/></g></svg>`;
}

type Layer = (typeof layers)[number];
