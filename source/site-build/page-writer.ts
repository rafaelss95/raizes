import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const EMPTY_STYLE_ID = '\0empty-style';
const STYLE_ENDING = '.css';
const sourceAliases = [
  { find: /^#source\//u, replacement: fileURLToPath(new URL('../', import.meta.url)) },
] as const;
const emptyStyles: Plugin = {
  enforce: 'pre',
  load: (id) => (id === EMPTY_STYLE_ID ? '' : null),
  name: 'empty-styles',
  resolveId: (id) => (id.endsWith(STYLE_ENDING) ? EMPTY_STYLE_ID : null),
};

export async function pageWriter<T>(file: string): Promise<T> {
  const { module } = await runnerImport<T>(file, {
    configFile: false,
    plugins: [emptyStyles, react()],
    resolve: { alias: [...sourceAliases] },
  });
  return module;
}
