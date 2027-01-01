import type { Badge } from '#source/client/scenes/tree-3d/badges';
import type { CameraView, Size } from '#source/client/scenes/tree-3d/camera';
import type { PartName, UniformValues } from '#source/client/scenes/tree-3d/graphics';
import type { OpenTree } from '#source/client/scenes/tree-3d/open-tree';
import type { Sky } from '#source/client/scenes/tree-3d/sky';
import type { NamePlace, PersonSpot } from '#source/client/scenes/tree-3d/tree-names';
import type { TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { badgeSize, drawnBadge } from '#source/client/scenes/tree-3d/badges';
import { HALF_VIEW_TANGENT, cameraView } from '#source/client/scenes/tree-3d/camera';
import { GLOW_VALUE_COUNT, setUniforms } from '#source/client/scenes/tree-3d/graphics';
import { currentTree, treeScreen, treeViewer } from '#source/client/scenes/tree-3d/open-tree';
import { skyAt } from '#source/client/scenes/tree-3d/sky';
import { treeLights } from '#source/client/scenes/tree-3d/tree-lights';
import { FACE_IN_PIXELS, personSpots, shownNames } from '#source/client/scenes/tree-3d/tree-names';
import { valuesOf } from '#source/client/scenes/tree-3d/vectors';

const FAINTEST_FACE = 0.02;
const FAINTEST_NAME = 0.02;
const NAME_FADING = 0.14;
const SHARPEST_NAMES = 2.5;

export function drawTree(): void {
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const screen = treeScreen();
  const view = cameraView(opened.camera, screen.width / screen.height);
  drawScene(opened, screen, view);
  opened.spots = personSpots({ ...opened, screen, view });
  drawNames(opened, screen);
}

export function namesCanvas(): HTMLCanvasElement | null {
  return treeViewer().querySelector<HTMLCanvasElement>('.tree-names');
}

function badgeOf({ badges }: OpenTree, person: TreePerson): Badge {
  const known = badges.get(person.id);
  if (known != null) {
    return known;
  }
  const badge = drawnBadge(person);
  badges.set(person.id, badge);
  return badge;
}

function drawBadge(
  context: CanvasRenderingContext2D,
  { size, strength, x, y }: PersonSpot,
  { image }: Badge,
): void {
  const growth = Math.min(1.12, Math.max(0.01, clamp(strength * 3)));
  const scale = (size / FACE_IN_PIXELS) * growth;
  Object.assign(context, { globalAlpha: clamp(strength) });
  context.drawImage(
    image,
    0,
    0,
    badgeSize.width,
    badgeSize.faceHeight,
    x - (badgeSize.width / 2) * scale,
    y - 70 * scale,
    badgeSize.width * scale,
    badgeSize.faceHeight * scale,
  );
}

function drawBadgeName(
  context: CanvasRenderingContext2D,
  { x }: PersonSpot,
  { image }: Badge,
  { middle, scale }: NamePlace,
): void {
  context.drawImage(
    image,
    0,
    badgeSize.faceHeight,
    badgeSize.width,
    badgeSize.nameHeight,
    x - (badgeSize.width / 2) * scale,
    middle - 21 * scale,
    badgeSize.width * scale,
    badgeSize.nameHeight * scale,
  );
}

function drawLights(opened: OpenTree, uniforms: UniformValues, warmth: number): void {
  const { graphics, meshes } = opened.graphics;
  const lights = treeLights({ ...opened, warmth });
  graphics.enable(graphics.BLEND);
  graphics.blendFunc(graphics.ONE, graphics.ONE);
  graphics.depthMask(false);
  setUniforms(opened.graphics, 'glows', {
    ...uniforms,
    uHeight: graphics.drawingBufferHeight / (2 * HALF_VIEW_TANGENT),
  });
  graphics.bindVertexArray(meshes.glows.vertexArray);
  graphics.bindBuffer(graphics.ARRAY_BUFFER, meshes.glows.buffer);
  graphics.bufferSubData(graphics.ARRAY_BUFFER, 0, new Float32Array(lights));
  graphics.drawArrays(graphics.POINTS, 0, lights.length / GLOW_VALUE_COUNT);
  graphics.bindVertexArray(null);
}

function drawNames(opened: OpenTree, screen: Size): void {
  const canvas = namesCanvas();
  const context = canvas?.getContext('2d');
  if (canvas == null || context == null) {
    return;
  }
  const scale = Math.min(SHARPEST_NAMES, devicePixelRatio);
  fitCanvas(canvas, screen, scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, screen.width, screen.height);
  const { spots } = opened;
  const names = shownNames(spots, (person) => badgeOf(opened, person).halfNameWidth);
  const sortedSpots = spots.toSorted((one, other) => Number(one.isChosen) - Number(other.isChosen));
  for (const spot of sortedSpots) {
    const name = names.get(spot.person.id);
    const visibility = nameVisibilityOf(opened, spot.person.id, name?.isShown ?? false);
    if (spot.strength <= FAINTEST_FACE) {
      continue;
    }
    const badge = badgeOf(opened, spot.person);
    drawBadge(context, spot, badge);
    if (name != null && visibility > FAINTEST_NAME) {
      context.globalAlpha = clamp(spot.strength) * visibility;
      drawBadgeName(context, spot, badge, name);
    }
  }
  context.globalAlpha = 1;
}

function drawPart(opened: OpenTree, name: PartName, uniforms: UniformValues): void {
  const { graphics, meshes } = opened.graphics;
  const { vertexArray, vertexCount } = meshes[name];
  setUniforms(opened.graphics, name, uniforms);
  graphics.bindVertexArray(vertexArray);
  graphics.drawArrays(graphics.TRIANGLES, 0, vertexCount);
}

function drawScene(opened: OpenTree, screen: Size, view: CameraView): void {
  const { graphics, leafCount, meshes } = opened.graphics;
  const { canvas } = graphics;
  const sky = skyAt(new Date());
  fitCanvas(canvas, screen, Math.min(opened.sharpness, devicePixelRatio));
  graphics.viewport(0, 0, canvas.width, canvas.height);
  graphics.disable(graphics.BLEND);
  graphics.enable(graphics.DEPTH_TEST);
  graphics.depthMask(true);
  graphics.depthFunc(graphics.LEQUAL);
  graphics.disable(graphics.CULL_FACE);
  graphics.clear(graphics.DEPTH_BUFFER_BIT | graphics.COLOR_BUFFER_BIT);
  const uniforms = sceneUniforms(opened, sky, view);
  drawPart(opened, 'ground', uniforms);
  drawPart(opened, 'wood', uniforms);
  setUniforms(opened.graphics, 'foliage', uniforms);
  graphics.bindVertexArray(meshes.foliage.vertexArray);
  graphics.drawArraysInstanced(graphics.TRIANGLES, 0, meshes.foliage.vertexCount, leafCount);
  drawPart(opened, 'background', uniforms);
  drawLights(opened, uniforms, sky.warmth);
}

function fitCanvas(canvas: Size, screen: Size, scale: number): void {
  const size = {
    height: Math.round(screen.height * scale),
    width: Math.round(screen.width * scale),
  };
  if (canvas.width !== size.width || canvas.height !== size.height) {
    Object.assign(canvas, size);
  }
}

function nameVisibilityOf({ nameVisibility }: OpenTree, id: string, isShown: boolean): number {
  const target = Number(isShown);
  const before = isMotionReduced() ? target : (nameVisibility.get(id) ?? target);
  const visibility = before + (target - before) * NAME_FADING;
  nameVisibility.set(id, visibility);
  return visibility;
}

function sceneUniforms(
  { camera, clock, growth, tree }: OpenTree,
  sky: Sky,
  view: CameraView,
): UniformValues {
  return {
    uAmbientLight: sky.ambientLight,
    uClock: clock,
    uDistance: camera.distance,
    uEye: valuesOf(view.eye),
    uForward: valuesOf(view.front),
    uGround: sky.ground,
    uGrown: smoothStep(growth / tree.growthEnd),
    uGrowth: growth,
    uReach: view.reach,
    uRight: valuesOf(view.right),
    uShade: sky.groundShade,
    uSkyBottom: sky.below,
    uSkyTop: sky.above,
    uStars: sky.starlight,
    uSunColor: sky.sun,
    uSunDirection: sky.sunDirection,
    uUp: valuesOf(view.up),
    uViewProjection: view.projection,
    uWarmth: sky.warmth,
  };
}
