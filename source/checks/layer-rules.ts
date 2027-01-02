import type { ScriptFile } from '#source/checks/syntax-tree';
import { importedNames, parsedScript } from '#source/checks/syntax-tree';

enum Layer {
  ADAPTERS = 'adapters',
  APPLICATION = 'application',
  CLIENT = 'client',
  CONTRACT = 'contract',
  DOMAIN = 'domain',
}

const SOURCE_PREFIX = '#source/';
const TOOLKIT_PREFIX = '@rafaelss95/toolkit/';
const allowedLayers = {
  [Layer.ADAPTERS]: ['adapters', 'application', 'contract', 'domain', 'errors'],
  [Layer.APPLICATION]: ['application', 'domain', 'errors'],
  [Layer.CLIENT]: ['checks', 'client', 'contract', 'copy', 'domain', 'errors', 'infrastructure'],
  [Layer.CONTRACT]: ['application', 'contract', 'domain', 'errors'],
  [Layer.DOMAIN]: ['domain', 'errors'],
} satisfies Record<Layer, ReadonlyArray<string>>;
const allowedPackages = {
  [Layer.ADAPTERS]: [],
  [Layer.APPLICATION]: ['valibot'],
  [Layer.CLIENT]: [
    '@base-ui/react',
    'd3-geo',
    'fflate',
    'motion',
    '@cantoo/pdf-lib',
    'react',
    'react-dom',
    'react-router',
    '@react-three/fiber',
    'three',
    'valibot',
  ],
  [Layer.CONTRACT]: ['valibot'],
  [Layer.DOMAIN]: ['valibot'],
} satisfies Record<Layer, ReadonlyArray<string>>;

export function layerProblems(file: ScriptFile): ReadonlyArray<string> {
  const layer = Object.values(Layer).find((name) => file.path.startsWith(`source/${name}/`));
  return layer == null
    ? []
    : importedNames(parsedScript(file)).flatMap((name) =>
        isAllowed(layer, name)
          ? []
          : [`${file.path} imports ${name}, which the ${layer} layer may not use`],
      );
}

function isAllowed(layer: Layer, name: string): boolean {
  if (name.startsWith(SOURCE_PREFIX)) {
    const [folder = ''] = name.slice(SOURCE_PREFIX.length).split('/');
    return allowedLayers[layer].some((allowed) => allowed === folder);
  }
  return (
    name.startsWith(TOOLKIT_PREFIX) ||
    allowedPackages[layer].some((allowed) => name === allowed || name.startsWith(`${allowed}/`))
  );
}
