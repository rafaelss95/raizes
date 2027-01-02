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
      'chip-button.tsx',
      'clue-row.tsx',
      'count-button.tsx',
      'event-line.tsx',
      'fact-tile.tsx',
      'film-corner.tsx',
      'filter-group.tsx',
      'line-button.tsx',
      'loading.tsx',
      'map-controls.tsx',
      'map-pin.tsx',
      'map-row.tsx',
      'map-sheet.tsx',
      'media-card.tsx',
      'message-rows.tsx',
      'panel-action.tsx',
      'record-row.tsx',
      'ring-rows.tsx',
      'select-parts.tsx',
      'spotlight-note.tsx',
      'tabs.tsx',
      'text-button.tsx',
      'window-head.tsx',
    ],
    tags: ['button'],
  },
  {
    advice: 'use the fields of the design system',
    files: [
      'file-choice.tsx',
      'foot-note.tsx',
      'select-field.tsx',
      'switch.tsx',
      'text-area-field.tsx',
      'text-field.tsx',
    ],
    tags: ['input', 'select', 'textarea'],
  },
  {
    advice: 'use the typography of the design system',
    files: [
      'dot-line.tsx',
      'empty-state.tsx',
      'event-line.tsx',
      'fact-tile.tsx',
      'film-choices.tsx',
      'film-ending.tsx',
      'film-picture.tsx',
      'fold.tsx',
      'form.tsx',
      'help-note.tsx',
      'map-controls.tsx',
      'map-row.tsx',
      'map-sheet.tsx',
      'media-card.tsx',
      'message-events.tsx',
      'message-rows.tsx',
      'message.tsx',
      'quote-box.tsx',
      'record-head.tsx',
      'record-row.tsx',
      'ring-rows.tsx',
      'section.tsx',
      'select-parts.tsx',
      'sheet-parts.tsx',
      'spotlight-note.tsx',
      'switch.tsx',
      'text-comparison.tsx',
      'window-message.tsx',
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
