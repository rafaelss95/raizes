import type { Page } from '@playwright/test';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import sharp from 'sharp';
import type { Film } from '#tests/screens/films';
import { RECOLLECTIONS_PATH } from '#source/infrastructure/wire-format';
import { SCREEN_MOMENT } from '#tests/screens/frozen-clock';
import { prepareVisit, settledScreen, watchTimers } from '#tests/screens/screen-visit';

const FILM_MOMENT = '2026-05-20T15:02:00.000Z';
const START_MOMENT = '2026-05-20T15:00:01.000Z';
const DRAWN_FRAME_IN_MILLISECONDS = 16;
const FRAME_GAP_IN_PIXELS = 4;
const FRAME_HEIGHT_IN_PIXELS = 422;
const LATE_PARTS_IN_MILLISECONDS = 1000;

export async function filmed(page: Page, film: Film): Promise<Buffer> {
  await prepareVisit(page, film);
  await startClock(page, film);
  const isPlayed = film.steps.length > 0 && film.movesFromStart !== true;
  await page.emulateMedia({ reducedMotion: isPlayed ? 'reduce' : 'no-preference' });
  await page.route(`**${RECOLLECTIONS_PATH}`, (route) => route.abort());
  await page.goto(`/${film.address}`);
  await settledScreen(page, LATE_PARTS_IN_MILLISECONDS);
  if (isPlayed) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.clock.pauseAt(instantFrom(FILM_MOMENT));
    await finishAnimations(page);
  }
  for (const step of film.steps) {
    await step(page);
  }
  await (film.hasTrueAges === true ? holdAges(page) : holdAnimations(page, 0));
  const frames: Buffer[] = [];
  for (let frame = 0; frame < film.frameCount; frame += 1) {
    if (frame > 0) {
      await passFrame(page, film);
    }
    frames.push(await page.screenshot({ animations: 'allow', caret: 'hide' }));
  }
  return strip(frames);
}

async function passFrame(page: Page, { hasTrueAges, pace }: Film): Promise<void> {
  if (hasTrueAges !== true) {
    await page.clock.runFor(pace);
    await settledScreen(page, 0);
    await holdAnimations(page, pace);
    return;
  }
  for (let passed = 0; passed < pace; passed += DRAWN_FRAME_IN_MILLISECONDS) {
    await page.clock.runFor(DRAWN_FRAME_IN_MILLISECONDS);
    await holdAges(page);
  }
  await settledScreen(page, 0);
}

async function holdAges(page: Page): Promise<void> {
  await page.evaluate('globalThis.holdAges()');
}

async function keepAges(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const births = new WeakMap<Animation, number>();
    const nativeFrame = requestAnimationFrame.bind(globalThis);
    const loading = { isOver: false };
    const keepBirth = (animation: Animation): void => {
      births.set(animation, performance.now());
      Object.defineProperty(animation, 'startTime', { value: null, writable: true });
    };
    const hold = (): void => {
      for (const animation of document.getAnimations()) {
        if (!births.has(animation)) {
          keepBirth(animation);
        } else if (animation.playState === 'finished') {
          continue;
        }
        const age = performance.now() - (births.get(animation) ?? 0);
        animation.pause();
        if (age < Number(animation.effect?.getComputedTiming().endTime)) {
          animation.currentTime = age;
        } else {
          animation.finish();
        }
      }
    };
    const holdWhileLoading = (): void => {
      if (!loading.isOver) {
        hold();
        nativeFrame(holdWhileLoading);
      }
    };
    Object.assign(Element.prototype, {
      animate: new Proxy<Animate>(Reflect.get(Element.prototype, 'animate'), {
        apply: (animate: Animate, element: Element, looks: Parameters<Animate>): Animation => {
          const animation = Reflect.apply(animate, element, looks);
          keepBirth(animation);
          animation.pause();
          return animation;
        },
      }),
    });
    Object.assign(globalThis, {
      holdAges: (): void => {
        loading.isOver = true;
        hold();
      },
    });
    nativeFrame(holdWhileLoading);
  });
}

async function startClock(page: Page, film: Film): Promise<void> {
  if (film.hasTrueAges === true) {
    await keepAges(page);
  }
  await page.clock.install({ time: instantFrom(SCREEN_MOMENT) });
  await (film.steps.length === 0 || film.movesFromStart === true
    ? page.clock.pauseAt(instantFrom(START_MOMENT))
    : watchTimers(page));
  if (film.movesFromStart === true) {
    await keepEvenFrames(page);
  }
}

async function keepEvenFrames(page: Page): Promise<void> {
  await page.addInitScript(
    ({ frame, start }) => {
      const nativeFrame = requestAnimationFrame;
      const now = (): number => Math.ceil((Date.now() - start) / frame) * frame;
      Object.assign(performance, { now });
      Object.assign(globalThis, {
        requestAnimationFrame: (draw: FrameRequestCallback): number =>
          nativeFrame(() => draw(now())),
      });
    },
    { frame: DRAWN_FRAME_IN_MILLISECONDS, start: instantFrom(START_MOMENT).getTime() },
  );
}

async function finishAnimations(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getComputedTiming().iterations === Infinity) {
        continue;
      }
      animation.finish();
    }
  });
}

async function holdAnimations(page: Page, time: number): Promise<void> {
  await page.evaluate((passed) => {
    for (const animation of document.getAnimations()) {
      if (animation.playState === 'finished') {
        continue;
      }
      const end = Number(animation.effect?.getComputedTiming().endTime);
      const isHeld = animation.playState === 'paused';
      const current = isHeld ? Number(animation.currentTime) + passed : 0;
      animation.pause();
      animation.currentTime = current;
      if (current < end) {
        continue;
      }
      animation.finish();
    }
  }, time);
}

async function strip(frames: ReadonlyArray<Buffer>): Promise<Buffer> {
  const pictures = await Promise.all(
    frames.map((frame) => sharp(frame).resize({ height: FRAME_HEIGHT_IN_PIXELS }).png().toBuffer()),
  );
  const [first] = pictures;
  const { width: frameWidth } = await sharp(first).metadata();
  const width = frameWidth + FRAME_GAP_IN_PIXELS;
  return sharp({
    create: {
      background: '#ffffff',
      channels: 3,
      height: FRAME_HEIGHT_IN_PIXELS,
      width: width * pictures.length,
    },
  })
    .composite(pictures.map((input, index) => ({ input, left: index * width, top: 0 })))
    .png()
    .toBuffer();
}

type Animate = Element['animate'];
