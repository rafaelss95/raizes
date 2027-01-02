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
      'compare-button.tsx',
      'compare-choices.tsx',
      'compare-side.tsx',
      'drop-menu.tsx',
      'filter-group.tsx',
      'loading.tsx',
      'media-card.tsx',
      'page-header.tsx',
      'result-bar.tsx',
      'scene-button.tsx',
      'select-parts.tsx',
      'side-drawer.tsx',
      'side-sheet.tsx',
      'tabs.tsx',
      'term-list.tsx',
      'tree-controls.tsx',
      'view-switch.tsx',
      'window-head.tsx',
    ],
    tags: ['button'],
  },
  {
    advice: 'use the fields of the design system',
    files: ['file-invitation.tsx', 'radio-cards.tsx', 'search-field.tsx'],
    tags: ['input', 'select', 'textarea'],
  },
  {
    advice: 'use the typography of the design system',
    files: [
      'bare-page.tsx',
      'card-grid.tsx',
      'compare-choices.tsx',
      'compare-side.tsx',
      'empty-note.tsx',
      'empty-state.tsx',
      'help-note.tsx',
      'legend.tsx',
      'letter-section.tsx',
      'loading.tsx',
      'media-card.tsx',
      'page-layout.tsx',
      'reader-text.tsx',
      'result-bar.tsx',
      'select-parts.tsx',
      'term-list.tsx',
    ],
    tags: ['b', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'i', 'p', 'small', 'strong', 'time'],
  },
] as const satisfies ReadonlyArray<NativeTagGroup>;

export function nativeTagProblems(
  files: ReadonlyArray<ScriptFile>,
  known: KnownTags,
): ReadonlyArray<string> {
  const tagsByPath = new Map(files.map((file) => [file.path, strayTags(file)]));
  const added = [...tagsByPath].flatMap(([path, tags]) =>
    tags.flatMap((tag) =>
      known[path]?.includes(tag) === true
        ? []
        : [`${path} renders a native <${tag}>; ${groupOf(tag)?.advice ?? ''}`],
    ),
  );
  const finished = Object.entries(known).flatMap(([path, tags]) =>
    tags.flatMap((tag) =>
      tagsByPath.get(path)?.includes(tag) === true
        ? []
        : [`${path} renders no native <${tag}> any more; take it out of native-tags.json`],
    ),
  );
  return [added, finished].flat();
}

function strayTags(file: ScriptFile): ReadonlyArray<string> {
  if (!file.path.startsWith(DESIGN_SYSTEM_FOLDER) || !isTsxFile(file.path)) {
    return [];
  }
  const source = parsedScript(file);
  const tags = nodesIn(source).flatMap((node) =>
    ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)
      ? [node.tagName.getText(source)]
      : [],
  );
  return [...new Set(tags)].filter(
    (tag) => groupOf(tag)?.files.includes(basename(file.path)) === false,
  );
}

function groupOf(tag: string): NativeTagGroup | undefined {
  return nativeTagGroups.find(({ tags }: NativeTagGroup) => tags.includes(tag));
}

export type KnownTags = Readonly<Record<string, ReadonlyArray<string>>>;

type NativeTagGroup = { advice: string; files: ReadonlyArray<string>; tags: ReadonlyArray<string> };
