import type { WeakLevel } from '#source/client/family/link-level';
import type { SprayLook } from '#source/client/tree/canopy-foliage';
import type {
  Bud,
  CanopyLayout,
  Limb,
  PersonCluster,
  PlacedPerson,
  Vacancy,
} from '#source/client/tree/canopy-types';
import type { CardLook } from '#source/client/tree/card-look';
import type { UnionLook, UnionMark } from '#source/client/tree/couples';
import type { KinLineLook } from '#source/client/tree/kin-lines';
import type { LeafTileLook } from '#source/client/tree/leaf-merging';
import type { LinkLineLook } from '#source/client/tree/link-lines';
import type { LinkTagLook } from '#source/client/tree/link-tags';
import type { ScenePart } from '#source/client/tree/scene-part';
import { weakLevelBetween } from '#source/client/family/link-level';
import { isBudInBloom } from '#source/client/tree/canopy-buds';
import { foliage } from '#source/client/tree/canopy-foliage';
import { isLinesView } from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { cardPart } from '#source/client/tree/card-look';
import { unionLines, unionMarks } from '#source/client/tree/couples';
import { kinLines } from '#source/client/tree/kin-lines';
import { directUnionLines, linkLines } from '#source/client/tree/link-lines';
import { linkTags } from '#source/client/tree/link-tags';
import { limbKey, scenePart, withUniqueKeys } from '#source/client/tree/scene-part';
import { treeInks } from '#source/client/tree/tree-ink';

export function canopyScene(layout: CanopyLayout): CanopyScene {
  const { boxes, buds, placedPeople, positions, vacancies, worldHeight, worldWidth } = layout;
  const drawing = isLinesView() ? linesDrawing(layout) : canopyDrawing(layout);
  return {
    ...drawing,
    boxes,
    buds: buds.map((bud) =>
      scenePart(bud.key, [bud], { ...bud, isInBloom: isBudInBloom(bud, positions) }),
    ),
    cards: placedPeople.map((placed) => cardPart(placed)),
    kinLines: kinLines(layout),
    tags: linkTags(layout),
    unionMarks: unionMarks(layout).map((mark) => scenePart(mark.key, [mark], mark)),
    vacancies: withUniqueKeys(
      vacancies.map((vacancy) => scenePart(`vacancy ${vacancy.childId}`, [vacancy], vacancy)),
    ),
    worldHeight,
    worldWidth,
  };
}

export function partsOf(scene: CanopyScene): ReadonlyArray<ScenePart<object>> {
  const { buds, cards, limbs, links, sprays, tags, tiles, unions, unionMarks: marks } = scene;
  return [buds, cards, limbs, links, marks, sprays, tags, tiles, unions, scene.vacancies].flat();
}

function canopyDrawing(layout: CanopyLayout): SceneDrawing {
  const { groundY, limbs, placedPeople } = layout;
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  const root = placedPeople.find((placed) => placed.role === PersonRole.ROOT);
  return {
    ...foliage(layout, placedById, treeInks),
    limbs: withUniqueKeys(
      limbs.map((limb) =>
        scenePart(limbKey(limb), limb.points, {
          level: placedById.get(limb.childId)?.level ?? 0,
          limb,
          weakLevel: weakLevelBetween(limb.parentId, limb.childId),
        }),
      ),
    ),
    links: [],
    trunk: root == null ? null : { groundY, root },
    unions: unionLines(layout),
  };
}

function linesDrawing(layout: CanopyLayout): SceneDrawing {
  return {
    limbs: [],
    links: linkLines(layout),
    sprays: [],
    tiles: [],
    trunk: null,
    unions: directUnionLines(layout),
  };
}

type Bloom = { isInBloom: boolean };

export type BudLook = Bloom & Bud;

export type CanopyScene = SceneDrawing & SceneItems;

export type LimbLook = { level: number; limb: Limb; weakLevel: WeakLevel | null };

type SceneDrawing = {
  limbs: ReadonlyArray<ScenePart<LimbLook>>;
  links: ReadonlyArray<ScenePart<LinkLineLook>>;
  sprays: ReadonlyArray<ScenePart<SprayLook>>;
  tiles: ReadonlyArray<ScenePart<LeafTileLook>>;
  trunk: TrunkLook | null;
  unions: ReadonlyArray<ScenePart<UnionLook>>;
};

type SceneItems = {
  boxes: ReadonlyArray<PersonCluster>;
  buds: ReadonlyArray<ScenePart<BudLook>>;
  cards: ReadonlyArray<ScenePart<CardLook>>;
  kinLines: ReadonlyArray<KinLineLook>;
  tags: ReadonlyArray<ScenePart<LinkTagLook>>;
  unionMarks: ReadonlyArray<ScenePart<UnionMark>>;
  vacancies: ReadonlyArray<ScenePart<Vacancy>>;
  worldHeight: number;
  worldWidth: number;
};

export type TrunkLook = { groundY: number; root: PlacedPerson };
