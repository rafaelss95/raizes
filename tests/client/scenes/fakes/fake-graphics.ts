export enum GraphicsCheck {
  COMPILE = 'compile',
  LINK = 'link',
  SHADER = 'shader',
}

const CONSTANT_PATTERN = /^[A-Z][\dA-Z_]*$/u;
const MISSING_ATTRIBUTE = -1;
const uniformNames = [
  'uClock',
  'uEye',
  'uGround',
  'uGrowth',
  'uReach',
  'uSunColor',
  'uViewProjection',
];

export function fakeGraphics(canvas: object, { calls, failingCheck }: GraphicsRecord): object {
  const canCompile = failingCheck !== GraphicsCheck.COMPILE;
  const canLink = failingCheck !== GraphicsCheck.LINK;
  const canShade = failingCheck !== GraphicsCheck.SHADER;
  const answers: Readonly<Record<string, GraphicsAnswer>> = {
    createShader: () => (canShade ? {} : null),
    getActiveUniform: (_program, index) => ({ name: uniformNames[Number(index)] }),
    getAttribLocation: (_program, name) => (name === 'aSize' ? MISSING_ATTRIBUTE : 0),
    getExtension: () => ({ loseContext: (): number => calls.push('loseContext') }),
    getProgramParameter: (_program, name) =>
      name === 'ACTIVE_UNIFORMS' ? uniformNames.length : canLink,
    getShaderParameter: () => canCompile,
    getUniformLocation: (_program, name) => (name === 'uReach' ? null : { name }),
  };
  return new Proxy(
    { canvas, drawingBufferHeight: 0 },
    {
      get: (target, name): unknown => {
        const key = String(name);
        if (key in target) {
          return Reflect.get(target, name);
        }
        return CONSTANT_PATTERN.test(key)
          ? key
          : (...values: ReadonlyArray<unknown>): unknown => {
              calls.push(key);
              return (answers[key] ?? ((): object => ({})))(...values);
            };
      },
    },
  );
}

type GraphicsAnswer = (...values: ReadonlyArray<unknown>) => unknown;

export type GraphicsRecord = { calls: string[]; failingCheck: GraphicsCheck | null };
