import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const SOCKETS = 'cloudflare:sockets';
const TEXT_ENDING = '.txt';
const MAIL_SERVER = new URL('../support/mail-server.ts', import.meta.url).href;

export function readWorkerModules(): void {
  registerHooks({
    load: (address, context, next) =>
      address.endsWith(TEXT_ENDING)
        ? {
            format: 'module',
            shortCircuit: true,
            source: `export default ${JSON.stringify(readFileSync(fileURLToPath(address), 'utf8'))}`,
          }
        : next(address, context),
    resolve: (name, context, next) => next(name === SOCKETS ? MAIL_SERVER : name, context),
  });
}
