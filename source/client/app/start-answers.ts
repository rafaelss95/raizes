import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { START_ANSWERS_ELEMENT } from '#source/infrastructure/wire-format';

const RETURN_VISIT = 'back_forward';
const answers = new Map<string, unknown>();

export function readStartAnswers(): void {
  answers.clear();
  const element = document.querySelector(`[data-element="${START_ANSWERS_ELEMENT}"]`);
  const written = parsedJson(element?.textContent ?? null);
  if (!isRecord(written) || isReturnVisit()) {
    return;
  }
  for (const [path, answer] of Object.entries(written)) {
    answers.set(path, answer);
  }
}

export function takeStartAnswer(path: string): unknown {
  const answer = answers.get(path) ?? null;
  answers.delete(path);
  return answer;
}

function isReturnVisit(): boolean {
  const [visit] = performance.getEntriesByType('navigation');
  return valueAt(visit, 'type') === RETURN_VISIT;
}
