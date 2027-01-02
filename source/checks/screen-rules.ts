import ts from 'typescript';
import type { ScriptFile } from '#source/checks/syntax-tree';
import { importedNames, isTsxFile, nodesIn, parsedScript } from '#source/checks/syntax-tree';

const CLIENT_PREFIX = '#source/client/';
const COMMON_FEATURE = 'common';
const DESIGN_SYSTEM_FOLDER = 'source/client/design-system/';
const DESIGN_SYSTEM_PREFIX = '#source/client/design-system/';
const EMPTY_TRANSFORM_PATTERN = /^transform: 'none'$/u;
const FEATURE_PREFIX = '#source/client/features/';
const FEATURES_FOLDER = 'source/client/features/';
const NATIVE_TAG_PATTERN = /^[a-z][a-z\d]*$/u;
const libraryPrefixes = ['@base-ui/', 'motion'] as const;
const styleAttributes = new Set(['className', 'dangerouslySetInnerHTML', 'style']);

export function screenProblems(file: ScriptFile): ReadonlyArray<string> {
  if (file.path.startsWith(DESIGN_SYSTEM_FOLDER)) {
    return designSystemProblems(file);
  }
  if (file.path.startsWith(FEATURES_FOLDER)) {
    return featureProblems(file);
  }
  return isTsxFile(file.path) && file.path.startsWith('source/') ? markupProblems(file) : [];
}

function designSystemProblems(file: ScriptFile): ReadonlyArray<string> {
  const source = parsedScript(file);
  const imports = importedNames(source).flatMap((name) =>
    name.startsWith(CLIENT_PREFIX) && !name.startsWith(DESIGN_SYSTEM_PREFIX)
      ? [`${file.path} imports ${name}; the design system knows nothing of the site`]
      : [],
  );
  const motions = nodesIn(source).flatMap((node) =>
    ts.isPropertyAssignment(node) && EMPTY_TRANSFORM_PATTERN.test(node.getText(source))
      ? [`${file.path} moves to no transform; name the same functions, or a scale ends at zero`]
      : [],
  );
  return [imports, motions].flat();
}

function featureProblems(file: ScriptFile): ReadonlyArray<string> {
  const [ownFeature = ''] = file.path.slice(FEATURES_FOLDER.length).split('/');
  const imports = importedNames(parsedScript(file)).flatMap((name) => {
    if (libraryPrefixes.some((prefix) => name.startsWith(prefix))) {
      return [`${file.path} imports ${name}; wrap it in a design-system component`];
    }
    const [feature = ''] = name.slice(FEATURE_PREFIX.length).split('/');
    return name.startsWith(FEATURE_PREFIX) && feature !== ownFeature && feature !== COMMON_FEATURE
      ? [`${file.path} imports the ${feature} feature; share it through features/common`]
      : [];
  });
  return [imports, markupProblems(file)].flat();
}

function markupProblems(file: ScriptFile): ReadonlyArray<string> {
  const source = parsedScript(file);
  const problems = nodesIn(source).flatMap((node) => {
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source);
      return styleAttributes.has(name)
        ? [`passes ${name}; use the props of the design system`]
        : [];
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText(source);
      return NATIVE_TAG_PATTERN.test(name)
        ? [`renders a native <${name}>; compose components of the design system`]
        : [];
    }
    return [];
  });
  return [...new Set(problems)].map((problem) => `${file.path} ${problem}`);
}
