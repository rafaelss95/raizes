import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { BUILT_FOLDER, FAMILY_FILE } from '#scripts/site-folders';
import { measuredRound } from '#scripts/speed-round';
import { reportProblems } from '#source/checks/report';
import { speedReport } from '#source/checks/speed-rules';
import { StorageKey } from '#source/client/app/browser-storage';
import { familyFromFile } from '#source/family-file/computed-family';

const ADDRESS = 'http://raizes.test';
const ROUND_COUNT = 3;
const START_SCRIPT = `globalThis.__name = (named) => named; localStorage.setItem('${StorageKey.OPENING}', 'seen');`;
const HOME_PATH = 'index.html';
const phone = {
  deviceScaleFactor: 1,
  hasTouch: true,
  isMobile: true,
  viewport: { height: 956, width: 440 },
} as const;
if (existsSync(FAMILY_FILE) && familyFromFile(readFileSync(FAMILY_FILE, 'utf8')) != null) {
  const { lines, problems } = speedReport(await measuredRounds());
  process.stdout.write(`${lines.join('\n')}\n`);
  process.exitCode = reportProblems(problems);
} else {
  process.stdout.write('The family file is closed, so the speed of the tree is not measured\n');
}

async function measuredRounds(): Promise<ReadonlyArray<Awaited<ReturnType<typeof measuredRound>>>> {
  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext(phone);
  await context.addInitScript({ content: START_SCRIPT });
  await context.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url());
    const path = join(BUILT_FOLDER, pathname === '/' ? HOME_PATH : pathname);
    await route.fulfill(existsSync(path) ? { path } : { json: {}, status: 404 });
  });
  const rounds = [];
  for (let round = 0; round < ROUND_COUNT; round += 1) {
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(ADDRESS);
    rounds.push(await measuredRound(page));
    await page.close();
  }
  await browser.close();
  return rounds;
}
