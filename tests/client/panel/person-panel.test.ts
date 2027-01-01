import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof, Sex } from '#source/client/family/family-types';
import {
  closePanel,
  panelHtml,
  renderPanel,
  selectPerson,
  startPersonPanel,
} from '#source/client/panel/person-panel';
import { cardCopy } from '#source/client/texts/card-texts';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { companionOf, formerSpouseOf, spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';
import { twinFamily } from '#tests/support/twin-family';

const EXPECTED_AGE = 25;
const CLOSE_MILLISECONDS = 280;

class FakeElement extends EventTarget {
  readonly classList = { toggle: vi.fn<() => boolean>() };
  readonly dataset: Record<string, string> = {};
  readonly querySelectorAll = vi.fn<() => ReadonlyArray<HTMLElement>>(() => []);
  readonly setAttribute = vi.fn<(name: string, value: string) => void>();
  readonly style = { transform: '' };
  hidden = true;
  innerHTML = '';
  matched = '';

  closest(selector: string): FakeElement | null {
    return selector === this.matched ? this : null;
  }

  hasAttribute(name: string): boolean {
    return name === 'hidden' && this.hidden;
  }
}

function changedFamily(id: string, changes: Partial<Person>): Person {
  const people = sampleFamily.people.map((person) =>
    person.id === id ? { ...person, ...changes } : person,
  );
  setFamily({ ...sampleFamily, people });
  const changed = people.find((person) => person.id === id);
  if (changed == null) {
    throw new RangeError(id);
  }
  return changed;
}

function press(panel: FakeElement, target: Partial<FakeElement>): void {
  const event = new Event('click');
  Object.defineProperty(event, 'target', { value: Object.assign(new FakeElement(), target) });
  panel.dispatchEvent(event);
}

function openPage(isNarrow: boolean): FakeElement {
  const panel = new FakeElement();
  const world = new FakeElement();
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('Element', FakeElement);
  vi.stubGlobal('HTMLElement', FakeElement);
  vi.stubGlobal('document', {
    documentElement: { toggleAttribute: vi.fn<() => void>() },
    querySelector: (selector: string) => (selector === '[data-element="world"]' ? world : panel),
  });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string): string => name }));
  vi.stubGlobal('history', {
    go: vi.fn<() => void>(),
    pushState: vi.fn<() => void>(),
    replaceState: vi.fn<() => void>(),
  });
  vi.stubGlobal('location', { origin: 'https://example.com', pathname: '/' });
  vi.stubGlobal('matchMedia', () => ({ matches: isNarrow }));
  return panel;
}

beforeEach(() => {
  registerPageActions({
    markGlossary: vi.fn<(elements: ReadonlyArray<HTMLElement>) => void>(),
    showDoubts: vi.fn<(id: string) => void>(),
    showLevelMoves: vi.fn<(id: string) => void>(),
  });
  vi.useFakeTimers();
  setFamily(sampleFamily);
  setViewer(null);
  Object.assign(viewState, { rootId: 'child', selectedId: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function withChild(person: Person, parents: ReadonlySet<string>, childId: string): Person {
  return parents.has(person.id) ? { ...person, children: [...person.children, childId] } : person;
}

test('shows a companion that only the other person names', () => {
  openPage(false);
  const html = panelHtml(changedFamily('companion', {}));
  expect(html).toContain(`>${capitalized(kinshipCopy.companion.feminine)}</div>`);
  expect(html).toContain('data-go-to="aunt"');
});

test('writes the family of a person', () => {
  openPage(false);
  const html = panelHtml(
    changedFamily('father', {
      relationships: [formerSpouseOf('mother'), spouseOf('stepmother'), companionOf('aunt')],
    }),
  );
  expect(html).toContain('>Pai</div>');
  expect(html).toContain('data-go-to="grandfather">Gil Lago Filho</button>');
  expect(html).not.toContain('>Filhos</div>');
  expect(html).toContain(`>${marriageListTexts.order(1)}</div>`);
  expect(html).toContain(capitalized(kinshipCopy.formerSpouse));
  expect(html).toContain(`>${marriageListTexts.union}</div>`);
  expect(html).toContain(panelCopy.partnershipNote);
  expect(html).toContain(panelCopy.viewAs('Beto'));
});

test('leaves out the button of the person the tree already starts from', () => {
  openPage(false);
  const html = panelHtml(changedFamily('child', {}));
  expect(html).not.toContain('view-from-here');
  expect(html).toContain('>Meio-irmão</div>');
});

test('writes every other fact of a person', () => {
  openPage(false);
  const html = panelHtml(
    changedFamily('mother', {
      baptism: 'Capela',
      details: [{ label: 'Ofício', text: 'Costura' }],
      isMotherUndisclosed: true,
      links: [{ address: 'https://example.com/a?b&c', title: 'Livro <1>' }],
      notes: ['Primeira', 'Segunda'],
      places: [{ label: 'Casa', place: 'Vila & Lago' }],
      sources: ['Caderno', 'Livro'],
    }),
  );
  expect(html).toContain(panelCopy.undisclosedMother);
  expect(html).toContain('>Irmã</div>');
  expect(html).toContain('">Segunda</div>');
  expect(html).toContain(panelCopy.papers);
  expect(html).toContain('query=Vila%20%26%20Lago"');
  expect(html).toContain('href="https://example.com/a?b&amp;c"');
  expect(html).toContain('>Ver fonte ↗</span>');
  expect(panelHtml(changedFamily('aunt', {}))).not.toContain(panelCopy.papers);
});

test('tells what is unknown about a person', () => {
  openPage(false);
  const html = panelHtml(changedFamily('grandmother', { isDeceased: true }));
  expect(html).toContain('</svg><span>Helena');
  expect(html).toContain(panelCopy.unknownDate);
  expect(html).toContain(panelCopy.unknownDate);
  expect(html).toContain(panelCopy.unidentifiedFather);
  expect(html).toContain(panelCopy.unidentifiedMother);
});

test('says that no record tells the surname', () => {
  openPage(false);
  const html = panelHtml(changedFamily('grandmother', { name: 'Helena' }));
  expect(html).toContain(cardCopy.missingSurname);
  expect(panelHtml(changedFamily('grandmother', { name: 'Helena Lago' }))).not.toContain(
    cardCopy.missingSurname,
  );
});

test('celebrates a birthday', () => {
  openPage(false);
  vi.setSystemTime('2026-03-02T12:00');
  expect(panelHtml(changedFamily('child', {}))).toContain(panelCopy.ageToday(EXPECTED_AGE));
  expect(panelHtml(changedFamily('child', { shortBirth: 'n. 02/03' }))).toContain(
    panelCopy.birthdayToday,
  );
});

test('opens on a person and closes with the view it found', () => {
  const panel = openPage(true);
  const updateHighlight = vi.fn<() => void>();
  registerPageActions({ updateHighlight });
  selectPerson('father');
  vi.runAllTimers();
  expect(panel.hidden).toBe(false);
  expect(panel.innerHTML).toContain('Beto Lago');
  closePanel();
  expect(panel.hidden).toBe(true);
  vi.advanceTimersByTime(CLOSE_MILLISECONDS);
  expect(panel.innerHTML).toBe('');
  expect(updateHighlight).toHaveBeenCalledOnce();
});

test('keeps the text of a panel that opens again while it closes', () => {
  const panel = openPage(false);
  viewState.selectedId = 'mother';
  renderPanel();
  closePanel();
  renderPanel();
  vi.runAllTimers();
  expect(panel.innerHTML).toContain('Clara do Bosque');
});

test('answers each control of the panel', () => {
  const panel = openPage(false);
  const calls: string[] = [];
  registerPageActions({
    openDocument: (id) => {
      calls.push(`document ${id}`);
    },
    openGodparent: (name, childId) => {
      calls.push(`godparent ${name} of ${childId}`);
    },
    openPerson: (id) => {
      calls.push(`person ${id}`);
    },
    openSuggestion: (id) => {
      calls.push(`suggest ${String(id)}`);
    },
    updateHighlight: () => {
      calls.push('highlight');
    },
    viewAs: (id) => {
      calls.push(`view ${id}`);
    },
  });
  startPersonPanel();
  viewState.selectedId = 'mother';
  press(panel, { dataset: { document: 'book' }, matched: '[data-document]' });
  press(panel, { dataset: { godparent: 'Rui' }, matched: '[data-godparent]' });
  press(panel, { dataset: { goTo: 'aunt' }, matched: '[data-go-to]' });
  press(panel, { dataset: { element: 'suggest-from-panel' }, matched: '[data-element]' });
  press(panel, { dataset: { element: 'view-from-here' }, matched: '[data-element]' });
  press(panel, { dataset: { element: 'world' }, matched: '[data-element]' });
  press(panel, { matched: '[data-element="close-panel"]' });
  expect(calls).toStrictEqual([
    'document book',
    'godparent Rui of mother',
    'person aunt',
    'suggest mother',
    'view mother',
    'highlight',
  ]);
  expect(viewState.selectedId).toBeNull();
});

test('writes once a marriage that only a detail tells', () => {
  openPage(false);
  const text = 'Married in 1950';
  const details = [{ fact: LifeFact.MARRIAGE, label: 'Marriage', text }];
  const html = panelHtml(changedFamily('father', { details, marriage: 'Married in 1940' }));
  expect(html).toContain(text);
  expect(html.indexOf(text)).toBe(html.lastIndexOf(text));
});

test('says that a sibling is only probable, from both sides', () => {
  openPage(false);
  const notes = ['O parentesco com Clara é provável. Só um relato.'];
  const aunt = changedFamily('aunt', { notes, siblingProof: Proof.PROBABLE });
  expect(panelHtml(aunt)).toContain('Com Clara: provável');
  expect(panelHtml(personOf('mother'))).toContain('Com Eva: provável');
});

test('offers the edit beside the close button, by its name', () => {
  const html = panelHtml(personOf('child'));
  const head = html.slice(0, html.indexOf('data-element="close-panel"'));
  expect(head).toContain(
    `data-element="edit-from-panel" data-editor-only aria-label="${panelCopy.edit}"`,
  );
});

test('links each twin to the other', () => {
  setFamily(twinFamily());
  expect(panelHtml(personOf('child'))).toContain('Gêmea de');
  expect(panelHtml(personOf('half'))).toContain('Gêmeo de');
});

test('tells a full sibling apart from a half sibling', () => {
  openPage(false);
  setFamily(sampleFamily);
  const child = personOf('child');
  const brother = { ...child, children: [], id: 'brother', name: 'Davi', sex: Sex.MALE };
  const parents = new Set(['father', 'mother']);
  const people = sampleFamily.people.map((person) => withChild(person, parents, 'brother'));
  setFamily({ ...sampleFamily, people: [...people, brother] });
  const html = panelHtml(personOf('child'));
  expect(html).toContain('>Irmão</div>');
  expect(html).toContain('>Meio-irmão</div>');
});
