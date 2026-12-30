import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { countWithWord } from '#source/client/family/count-words';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { viewCopy } from '#source/client/texts/view-texts';
import { portraitHtml } from '#source/client/views/family-portrait';
import { trailTo } from '#source/client/views/family-trail';
import { halfSiblingLabel, siblingGroup } from '#source/client/views/siblings';
import { partnerNote, unionText } from '#source/client/views/union-words';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('counts people with the word that fits them', () => {
  expect(countWithWord(['child'], ...viewCopy.children)).toBe('1 filha');
  expect(countWithWord(['child', 'half'], ...viewCopy.children)).toBe('2 filhos');
});

test('finds the way from the start person to the person in focus', () => {
  expect(trailTo('child', 'companion')).toStrictEqual(['child', 'mother', 'aunt', 'companion']);
  expect(trailTo('child', 'child')).toStrictEqual(['child']);
});

test('puts the oldest sibling first and names only the half siblings', () => {
  expect(siblingGroup('half')).toStrictEqual(['child', 'half']);
  expect(halfSiblingLabel('child', 'half')).toBe('Meio-irmão');
  expect(halfSiblingLabel('mother', 'aunt')).toBe('');
});

test.each([
  ['aunt', 'companion', viewCopy.companionOf.feminine, 'com Eva'],
  ['mother', 'father', 'Foi casada com ', 'foi casado com Clara'],
  ['father', 'stepmother', 'Casado com ', 'casada com Beto'],
  ['grandfather', 'grandmother', 'Foi casado com ', 'casada com Gil'],
])('tells the union of %s with %s', (id, partnerId, text, note) => {
  expect(unionText(id, partnerId)).toBe(text);
  expect(partnerNote(id, partnerId)).toBe(note);
});

test('draws the portrait of the start person without a trail', () => {
  const html = portraitHtml('child');
  expect(html).not.toContain('class="trail"');
  expect(html).toContain('--before-count:0;--after-count:1');
  expect(html).toContain('class="figure neighbor distance-1" type="button" data-focus="half"');
  expect(html).toContain('<div class="points" aria-label="1 de 2 irmãos">');
  expect(html).not.toContain('class="children');
});

test('draws the partners who are together before the former ones', () => {
  const html = portraitHtml('father');
  expect(html).toContain('<b aria-current="true">Pai</b>');
  expect(html.indexOf('Casado com')).toBeLessThan(html.indexOf('Foi casado com'));
  expect(html).toContain('class="children in-row"');
});

test('asks for the parents nobody knows yet', () => {
  const html = portraitHtml('companion');
  expect(html.match(/data-suggest="companion"/gu)).toHaveLength(['father', 'mother'].length);
  expect(html).not.toContain('class="points"');
});

test('marks the parents and the children whose link is probable', () => {
  const probable = { parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: probable, father: probable }));
  const html = portraitHtml('father');
  expect(html).toContain('class="parents weak-parentage"');
  expect(html).toContain('class="figure child weak-parentage"');
  expect(html).toContain('<span class="link-note">parentesco: provável</span>');
  const proven = { proof: Proof.ORIGINAL };
  setFamily(familyWith({ child: proven, father: proven, half: proven }));
  expect(portraitHtml('father')).not.toContain('weak-parentage');
});
