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
      'filter-group.tsx',
      'line-button.tsx',
      'loading.tsx',
      'media-card.tsx',
      'message-rows.tsx',
      'panel-action.tsx',
      'record-row.tsx',
      'ring-rows.tsx',
      'select-parts.tsx',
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
      'fold.tsx',
      'form.tsx',
      'help-note.tsx',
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
      'switch.tsx',
      'text-comparison.tsx',
      'window-message.tsx',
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
