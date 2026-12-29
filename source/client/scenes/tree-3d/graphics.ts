import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import { limbMesh } from '#source/client/scenes/tree-3d/limb-mesh';
import { shaders } from '#source/client/scenes/tree-3d/shaders';
import { added, crossed, scaled, unit, valuesOf } from '#source/client/scenes/tree-3d/vectors';
import { ShaderError } from '#source/errors/shader-error';

export const GLOW_VALUE_COUNT = 8;
export const GLOW_LIMIT = 700;
const BYTES_PER_VALUE = 4;
const SHADER_START = '#version 300 es\nprecision highp float;\n';
const leafVein = { x: 0, y: 0.5, z: -0.03 };
const leafEdges = [
  { x: 0, y: 0, z: 0 },
  { x: -0.25, y: 0.34, z: 0.045 },
  { x: -0.19, y: 0.66, z: 0.035 },
  { x: 0, y: 1, z: -0.04 },
  { x: 0.19, y: 0.66, z: 0.035 },
  { x: 0.25, y: 0.34, z: 0.045 },
] as const;
const meshSources = {
  background: { attributes: [['aPoint', 2]], values: new Float32Array([-1, -1, 3, -1, -1, 3]) },
  glows: {
    attributes: [
      ['aPosition', 3],
      ['aColor', 4],
      ['aSize', 1],
    ],
    values: new Float32Array(GLOW_VALUE_COUNT * GLOW_LIMIT),
  },
  ground: {
    attributes: [['aPoint', 2]],
    values: new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]),
  },
} as const;
const woodAttributes = [
  ['aCenter', 3],
  ['aNormal', 3],
  ['aRadius', 1],
  ['aBirthTime', 1],
  ['aFlexibility', 1],
  ['aLight', 1],
  ['aSkin', 2],
] as const;

export function preparedGraphics(canvas: HTMLCanvasElement, tree: Tree3D): TreeGraphics | null {
  const graphics = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (graphics == null) {
    return null;
  }
  const programs = {
    background: createdProgram(graphics, shaders.background),
    foliage: createdProgram(graphics, shaders.foliage),
    glows: createdProgram(graphics, shaders.glows),
    ground: createdProgram(graphics, shaders.ground),
    wood: createdProgram(graphics, shaders.wood),
  };
  const meshOf = (name: PartName, source: MeshSource): Mesh =>
    createdMesh(graphics, programs[name], source);
  return {
    graphics,
    leafCount: tree.leaves.length,
    meshes: {
      background: meshOf('background', meshSources.background),
      foliage: foliageMesh(graphics, programs.foliage, tree),
      glows: meshOf('glows', meshSources.glows),
      ground: meshOf('ground', meshSources.ground),
      wood: meshOf('wood', { attributes: woodAttributes, values: limbMesh(tree) }),
    },
    programs,
  };
}

export function releaseGraphics({ graphics, meshes }: TreeGraphics): void {
  for (const { buffer } of Object.values(meshes)) {
    graphics.deleteBuffer(buffer);
  }
  graphics.getExtension('WEBGL_lose_context')?.loseContext();
}

export function setUniforms(
  { graphics, programs }: TreeGraphics,
  name: PartName,
  values: UniformValues,
): void {
  const { program, uniforms } = programs[name];
  graphics.useProgram(program);
  for (const [uniform, value] of Object.entries(values)) {
    const location = uniforms.get(uniform);
    if (location != null) {
      setUniform(graphics, location, value);
    }
  }
}

function createdMesh(
  graphics: WebGL2RenderingContext,
  { program }: Program,
  { attributes, divisor = 0, values, vertexArray = graphics.createVertexArray() }: MeshSource,
): Mesh {
  let valueCount = 0;
  for (const [, length] of attributes) {
    valueCount += length;
  }
  const buffer = graphics.createBuffer();
  graphics.bindVertexArray(vertexArray);
  graphics.bindBuffer(graphics.ARRAY_BUFFER, buffer);
  graphics.bufferData(graphics.ARRAY_BUFFER, values, graphics.STATIC_DRAW);
  let start = 0;
  for (const [name, length] of attributes) {
    const location = graphics.getAttribLocation(program, name);
    if (location >= 0) {
      graphics.enableVertexAttribArray(location);
      graphics.vertexAttribPointer(
        location,
        length,
        graphics.FLOAT,
        false,
        valueCount * BYTES_PER_VALUE,
        start * BYTES_PER_VALUE,
      );
      graphics.vertexAttribDivisor(location, divisor);
    }
    start += length;
  }
  graphics.bindVertexArray(null);
  return { buffer, vertexArray, vertexCount: values.length / valueCount };
}

function createdProgram(graphics: WebGL2RenderingContext, sources: ShaderSources): Program {
  const program = graphics.createProgram();
  const kinds = [
    [graphics.VERTEX_SHADER, sources.vertex],
    [graphics.FRAGMENT_SHADER, sources.fragment],
  ] as const;
  for (const [kind, source] of kinds) {
    const shader = graphics.createShader(kind);
    if (shader == null) {
      throw new ShaderError('The device does not create a shader');
    }
    graphics.shaderSource(shader, `${SHADER_START}${source}`);
    graphics.compileShader(shader);
    if (graphics.getShaderParameter(shader, graphics.COMPILE_STATUS) !== true) {
      throw new ShaderError('A shader of the tree does not compile');
    }
    graphics.attachShader(program, shader);
  }
  graphics.linkProgram(program);
  if (graphics.getProgramParameter(program, graphics.LINK_STATUS) !== true) {
    throw new ShaderError('The shaders of the tree do not link');
  }
  return { program, uniforms: uniformLocations(graphics, program) };
}

function foliageMesh(graphics: WebGL2RenderingContext, program: Program, { leaves }: Tree3D): Mesh {
  const mesh = createdMesh(graphics, program, {
    attributes: [
      ['aLocal', 3],
      ['aLocalNormal', 3],
    ],
    values: new Float32Array(leafTriangles()),
  });
  createdMesh(graphics, program, {
    attributes: [
      ['iPosition', 3],
      ['iSpin', 3],
      ['iColor', 3],
      ['iTiming', 4],
      ['iLight', 2],
    ],
    divisor: 1,
    values: new Float32Array(
      leaves.flatMap((leaf) =>
        [
          valuesOf(leaf.position),
          valuesOf(leaf.spin),
          leaf.color,
          [leaf.time, leaf.size, leaf.phase, leaf.flexibility],
          [leaf.light, leaf.occlusion],
        ].flat(),
      ),
    ),
    vertexArray: mesh.vertexArray,
  });
  return mesh;
}

function leafTriangles(): ReadonlyArray<number> {
  return leafEdges.flatMap((edge, index) => {
    const next = leafEdges[(index + 1) % leafEdges.length] ?? edge;
    const normal = unit(crossed(added(edge, leafVein, -1), added(next, leafVein, -1)));
    const front = normal.z < 0 ? scaled(normal, -1) : normal;
    return [leafVein, edge, next].flatMap((corner) => [valuesOf(corner), valuesOf(front)].flat());
  });
}

function setUniform(
  graphics: WebGL2RenderingContext,
  location: WebGLUniformLocation,
  value: UniformValue,
): void {
  if (typeof value === 'number') {
    graphics.uniform1f(location, value);
  } else if (value.length === 2) {
    graphics.uniform2fv(location, value);
  } else if (value.length === 3) {
    graphics.uniform3fv(location, value);
  } else {
    graphics.uniformMatrix4fv(location, false, value);
  }
}

function uniformLocations(
  graphics: WebGL2RenderingContext,
  program: WebGLProgram,
): ReadonlyMap<string, WebGLUniformLocation> {
  const uniformCount = numberFrom(
    String(graphics.getProgramParameter(program, graphics.ACTIVE_UNIFORMS)),
  );
  const locations = new Map<string, WebGLUniformLocation>();
  for (let index = 0; index < uniformCount; index += 1) {
    const name = graphics.getActiveUniform(program, index)?.name ?? '';
    const location = graphics.getUniformLocation(program, name);
    if (location != null) {
      locations.set(name, location);
    }
  }
  return locations;
}

type Mesh = { buffer: WebGLBuffer; vertexArray: WebGLVertexArrayObject; vertexCount: number };

type MeshSource = {
  attributes: ReadonlyArray<readonly [string, number]>;
  divisor?: number;
  values: Float32Array<ArrayBuffer>;
  vertexArray?: WebGLVertexArrayObject;
};

export type PartName = keyof typeof shaders;

type Program = { program: WebGLProgram; uniforms: ReadonlyMap<string, WebGLUniformLocation> };

type ShaderSources = { fragment: string; vertex: string };

export type TreeGraphics = {
  graphics: WebGL2RenderingContext;
  leafCount: number;
  meshes: Readonly<Record<PartName, Mesh>>;
  programs: Readonly<Record<PartName, Program>>;
};

type UniformValue =
  | Float32Array
  | number
  | readonly [number, number, number]
  | readonly [number, number];

export type UniformValues = Readonly<Record<string, UniformValue>>;
