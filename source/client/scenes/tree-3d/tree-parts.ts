import type { IUniform } from 'three';
import {
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  OneFactor,
  RawShaderMaterial,
} from 'three';
import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import { limbMesh } from '#source/client/scenes/tree-3d/limb-mesh';
import { shaders } from '#source/client/scenes/tree-3d/shaders';
import { GLOW_LIMIT, GLOW_VALUE_COUNT } from '#source/client/scenes/tree-3d/tree-lights';
import { added, crossed, scaled, unit, valuesOf } from '#source/client/scenes/tree-3d/vectors';

const SHADER_START = 'precision highp float;\n';
const flatAttributes = [['aPoint', 2]] as const;
const foliageAttributes = [
  ['iPosition', 3],
  ['iSpin', 3],
  ['iColor', 3],
  ['iTiming', 4],
  ['iLight', 2],
] as const;
const glowAttributes = [
  ['aPosition', 3],
  ['aColor', 4],
  ['aSize', 1],
] as const;
const glowing = {
  blendDst: OneFactor,
  blendSrc: OneFactor,
  blending: CustomBlending,
  depthWrite: false,
  transparent: true,
} as const;
const leafAttributes = [
  ['aLocal', 3],
  ['aLocalNormal', 3],
] as const;
const leafVein = { x: 0, y: 0.5, z: -0.03 };
const leafEdges = [
  { x: 0, y: 0, z: 0 },
  { x: -0.25, y: 0.34, z: 0.045 },
  { x: -0.19, y: 0.66, z: 0.035 },
  { x: 0, y: 1, z: -0.04 },
  { x: 0.19, y: 0.66, z: 0.035 },
  { x: 0.25, y: 0.34, z: 0.045 },
] as const;
const woodAttributes = [
  ['aCenter', 3],
  ['aNormal', 3],
  ['aRadius', 1],
  ['aBirthTime', 1],
  ['aFlexibility', 1],
  ['aLight', 1],
  ['aSkin', 2],
] as const;

export function treeParts(tree: Tree3D): TreeParts {
  const uniforms: Record<string, IUniform<UniformValue>> = {};
  const lights = new InterleavedBuffer(
    new Float32Array(GLOW_VALUE_COUNT * GLOW_LIMIT),
    GLOW_VALUE_COUNT,
  ).setUsage(DynamicDrawUsage);
  const glows = withAttributes(new BufferGeometry(), lights, glowAttributes);
  return {
    background: {
      geometry: geometryOf([-1, -1, 3, -1, -1, 3], flatAttributes),
      material: materialOf('background', uniforms),
    },
    foliage: { geometry: foliageOf(tree), material: materialOf('foliage', uniforms) },
    glows: { geometry: glows, material: materialOf('glows', uniforms) },
    ground: {
      geometry: geometryOf([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], flatAttributes),
      material: materialOf('ground', uniforms),
    },
    showLights: (values): void => {
      lights.array.set(values);
      lights.needsUpdate = true;
      glows.setDrawRange(0, values.length / GLOW_VALUE_COUNT);
    },
    showUniforms: (values): void => {
      for (const [name, value] of Object.entries(values)) {
        const uniform = uniforms[name];
        if (uniform == null) {
          uniforms[name] = { value };
        } else {
          uniform.value = value;
        }
      }
    },
    wood: {
      geometry: geometryOf(limbMesh(tree), woodAttributes),
      material: materialOf('wood', uniforms),
    },
  };
}

function foliageOf({ leaves }: Tree3D): BufferGeometry {
  const values = new Float32Array(
    leaves.flatMap((leaf) =>
      [
        valuesOf(leaf.position),
        valuesOf(leaf.spin),
        leaf.color,
        [leaf.time, leaf.size, leaf.phase, leaf.flexibility],
        [leaf.light, leaf.occlusion],
      ].flat(),
    ),
  );
  const triangles = new Float32Array(leafTriangles());
  const foliage = new InstancedBufferGeometry();
  const shape = new InterleavedBuffer(triangles, valueCountOf(leafAttributes));
  withAttributes(foliage, shape, leafAttributes);
  withAttributes(
    foliage,
    new InstancedInterleavedBuffer(values, valueCountOf(foliageAttributes)),
    foliageAttributes,
  );
  foliage.instanceCount = leaves.length;
  foliage.setDrawRange(0, shape.count);
  return foliage;
}

function geometryOf(values: ArrayLike<number>, attributes: PartAttributes): BufferGeometry {
  const buffer = new InterleavedBuffer(Float32Array.from(values), valueCountOf(attributes));
  const geometry = withAttributes(new BufferGeometry(), buffer, attributes);
  geometry.setDrawRange(0, buffer.count);
  return geometry;
}

function leafTriangles(): ReadonlyArray<number> {
  return leafEdges.flatMap((edge, index) => {
    const next = leafEdges[(index + 1) % leafEdges.length] ?? edge;
    const normal = unit(crossed(added(edge, leafVein, -1), added(next, leafVein, -1)));
    const front = normal.z < 0 ? scaled(normal, -1) : normal;
    return [leafVein, edge, next].flatMap((corner) => [valuesOf(corner), valuesOf(front)].flat());
  });
}

function materialOf(name: PartName, uniforms: Record<string, IUniform>): RawShaderMaterial {
  const { fragment, vertex } = shaders[name];
  const isGlow = name === 'glows';
  return new RawShaderMaterial({
    fragmentShader: `${SHADER_START}${fragment}`,
    glslVersion: GLSL3,
    uniforms,
    vertexShader: `${SHADER_START}${vertex}`,
    ...(isGlow ? glowing : { side: DoubleSide }),
  });
}

function valueCountOf(attributes: PartAttributes): number {
  let count = 0;
  for (const [, length] of attributes) {
    count += length;
  }
  return count;
}

function withAttributes(
  geometry: BufferGeometry,
  buffer: InterleavedBuffer,
  attributes: PartAttributes,
): BufferGeometry {
  let start = 0;
  for (const [name, length] of attributes) {
    geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, length, start));
    start += length;
  }
  return geometry;
}

type PartAttributes = ReadonlyArray<readonly [string, number]>;

type PartName = keyof typeof shaders;

type TreePart = { geometry: BufferGeometry; material: RawShaderMaterial };

type TreePartChanges = {
  showLights: (values: ReadonlyArray<number>) => void;
  showUniforms: (values: UniformValues) => void;
};

export type TreeParts = Readonly<Record<PartName, TreePart>> & TreePartChanges;

type UniformValue =
  | Float32Array
  | number
  | readonly [number, number, number]
  | readonly [number, number];

export type UniformValues = Readonly<Record<string, UniformValue>>;
