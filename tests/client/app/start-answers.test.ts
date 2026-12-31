import { beforeEach, expect, test, vi } from 'vitest';
import { readStartAnswers, takeStartAnswer } from '#source/client/app/start-answers';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';

const PATH = '/api/access';
const ANSWERS = JSON.stringify({ '/api/access': { ok: true }, '/api/other': { ok: true } });

beforeEach(() => {
  showControlsPage({
    markup: `<script data-element="start-answers" type="application/json">${ANSWERS}</script>`,
  });
});

test('gives each answer once', () => {
  readStartAnswers();
  expect(takeStartAnswer(PATH)).toStrictEqual({ ok: true });
  expect(takeStartAnswer(PATH)).toBeNull();
  expect(takeStartAnswer('/api/other')).toStrictEqual({ ok: true });
});

test('knows nothing of another path, or without answers in the page', () => {
  readStartAnswers();
  expect(takeStartAnswer('/api/nothing')).toBeNull();
  showControlsPage({ markup: '<main></main>' });
  readStartAnswers();
  expect(takeStartAnswer(PATH)).toBeNull();
});

test('leaves old answers alone when the page comes back from the history', () => {
  vi.stubGlobal('performance', { getEntriesByType: () => [{ type: 'back_forward' }] });
  readStartAnswers();
  expect(takeStartAnswer(PATH)).toBeNull();
});
