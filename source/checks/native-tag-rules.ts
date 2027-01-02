import { basename } from 'node:path';
import ts from 'typescript';
import type { ScriptFile } from '#source/checks/syntax-tree';
import { isTsxFile, nodesIn, parsedScript } from '#source/checks/syntax-tree';

const DESIGN_SYSTEM_FOLDER = 'source/client/design-system/';
const nativeTagGroups = [
  {
    advice: 'use the buttons of the design system',
    files: [
      'button.tsx',
      'card-grid.tsx',
      'chip-button.tsx',
      'choice-pills.tsx',
      'filter-group.tsx',
      'loading.tsx',
      'media-card.tsx',
      'result-bar.tsx',
      'scene-button.tsx',
      'select-parts.tsx',
      'tabs.tsx',
      'term-list.tsx',
      'window-head.tsx',
    ],
    tags: ['button'],
  },
  {
    advice: 'use the fields of the design system',
    files: ['search-field.tsx'],
    tags: ['input', 'select', 'textarea'],
  },
  {
    advice: 'use the typography of the design system',
    files: [
      'card-grid.tsx',
      'empty-note.tsx',
      'empty-state.tsx',
      'help-note.tsx',
      'letter-section.tsx',
      'loading.tsx',
      'media-card.tsx',
      'reader-text.tsx',
      'result-bar.tsx',
      'select-parts.tsx',
      'term-list.tsx',
    ],
    tags: ['b', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'i', 'p', 'small', 'strong', 'time'],
  },
] as const satisfies ReadonlyArray<NativeTagGroup>;

export function nativeTagProblems(file: ScriptFile): ReadonlyArray<string> {
  if (!file.path.startsWith(DESIGN_SYSTEM_FOLDER) || !isTsxFile(file.path)) {
    return [];
  }
  const source = parsedScript(file);
  const tags = new Set(
    nodesIn(source).flatMap((node) =>
      ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)
        ? [node.tagName.getText(source)]
        : [],
    ),
  );
  return [...tags].flatMap((tag) => {
    const group = groupOf(tag);
    return group == null || group.files.includes(basename(file.path))
      ? []
      : [`${file.path} renders a native <${tag}>; ${group.advice}`];
  });
}

export function finishedNativeFiles(files: ReadonlyArray<ScriptFile>): ReadonlyArray<string> {
  const textByName = new Map(
    files.flatMap(({ path, text }) =>
      path.startsWith(DESIGN_SYSTEM_FOLDER) ? [[basename(path), text] as const] : [],
    ),
  );
  return nativeTagGroups.flatMap((group: NativeTagGroup) =>
    group.files.flatMap((name) =>
      group.tags.some((tag) => textByName.get(name)?.includes(`<${tag}`) === true)
        ? []
        : [`${name} renders no native <${group.tags.join('>, <')}>; take it off the list`],
    ),
  );
}

function groupOf(tag: string): NativeTagGroup | undefined {
  return nativeTagGroups.find(({ tags }: NativeTagGroup) => tags.includes(tag));
}

type NativeTagGroup = { advice: string; files: ReadonlyArray<string>; tags: ReadonlyArray<string> };
