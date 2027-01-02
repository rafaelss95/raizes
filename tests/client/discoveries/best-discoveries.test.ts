import { expect, test } from 'vitest';
import type { Discovery } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { bestDiscoveries, subjectKinship } from '#source/client/discoveries/best-discoveries';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { personOf, setFamily } from '#source/client/family/family-store';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { discoveryFamilyWith, discoveryOf } from '#tests/support/discovery-family';
import { sceneFamily } from '#tests/support/scene-family';

const documentIds = ['list'];
const documented = [DiscoveryTopic.CRIME, DiscoveryTopic.DISPUTE, DiscoveryTopic.WORK].map(
  (topic) => discoveryOf(topic, { documentIds }),
);

function bestTexts(discoveries: ReadonlyArray<Discovery>): ReadonlyArray<string> {
  setViewer(null);
  setFamily(discoveryFamilyWith({ discoveries }));
  return bestDiscoveries().map(({ text }) => text);
}

test('takes one documented story of each topic', () => {
  const own = ['About dispute', 'About crime', 'About work'];
  const texts = bestTexts([
    ...documented,
    discoveryOf(DiscoveryTopic.CRIME, { documentIds, id: 'second', text: 'A second crime' }),
    discoveryOf(DiscoveryTopic.NICKNAME, { text: 'Without a document' }),
  ]);
  expect(texts.slice(-own.length)).toStrictEqual(own);
  expect(texts).not.toContain('Without a document');
  expect(texts).not.toContain('A second crime');
});

test('prefers the story without a doubt', () => {
  const doubtful = discoveryOf(DiscoveryTopic.CRIME, { documentIds, warning: 'A doubt' });
  const sure = discoveryOf(DiscoveryTopic.CRIME, { documentIds, id: 'sure', text: 'Sure' });
  const texts = bestTexts([doubtful, sure, ...documented.slice(1)]);
  expect(texts).toContain('Sure');
  expect(texts).not.toContain('About crime');
});

test('leaves slavery to its own topic', () => {
  const slavery = discoveryOf(DiscoveryTopic.SLAVERY, { documentIds });
  expect(bestTexts([...documented, slavery])).not.toContain('About slavery');
});

test('fills a short list with stories that have no document', () =>
  expect(bestTexts([discoveryOf(DiscoveryTopic.NICKNAME)])).toContain('About nickname'));

test('tells the kinship only when the title names one relative', () => {
  setViewer(null);
  setFamily(sceneFamily);
  viewState.rootId = 'child';
  const personIds = ['father', 'mother'];
  const father = personOf('father').name;
  const mother = personOf('mother').name;
  expect(subjectKinship(cardOf({ personIds, title: father }))).toMatch(/^Pai/u);
  expect(subjectKinship(cardOf({ personIds, title: `${father} e ${mother}` }))).toBeNull();
  expect(subjectKinship(cardOf({ personIds, title: 'Someone else' }))).toBeNull();
});

test('begins with the stories of the ancestors of the viewer', () => {
  const others = [DiscoveryTopic.CRIME, DiscoveryTopic.DISPUTE, DiscoveryTopic.WORK].map((topic) =>
    discoveryOf(topic, { documentIds, personIds: ['partner'] }),
  );
  const near = discoveryOf(DiscoveryTopic.WORK, {
    documentIds,
    id: 'near',
    personIds: ['founder'],
    text: 'About an ancestor',
  });
  setFamily(discoveryFamilyWith({ discoveries: [...others, near] }));
  setViewer('heir');
  const texts = bestDiscoveries().map(({ text }) => text);
  expect(texts.indexOf('About an ancestor')).toBeLessThan(texts.indexOf('About crime'));
  expect(texts).not.toContain('About work');
});
