import { spawnSync } from 'node:child_process';
import { PLACEHOLDER_ALLOWED, PLACEHOLDER_VARIABLE } from '#source/checks/site-rules';

const SCRIPT_ARGUMENT_COUNT = 2;
const WRANGLER_FILE = 'node_modules/wrangler/bin/wrangler.js';
const result = spawnSync(
  process.execPath,
  [WRANGLER_FILE, 'dev', ...process.argv.slice(SCRIPT_ARGUMENT_COUNT)],
  { env: { ...process.env, [PLACEHOLDER_VARIABLE]: PLACEHOLDER_ALLOWED }, stdio: 'inherit' },
);
process.exitCode = result.status ?? 1;
