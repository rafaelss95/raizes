import type { Family } from '#source/client/family/family-types';
import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import { documentAlerts } from '#source/client/tree-watch/document-rules';
import { isExplained } from '#source/client/tree-watch/explained-alert';
import { coupleAlerts, parentAlerts, siblingAlerts } from '#source/client/tree-watch/kin-rules';
import { knownLife } from '#source/client/tree-watch/known-life';
import { lifeAlerts } from '#source/client/tree-watch/life-rules';
import { repeatedPeople } from '#source/client/tree-watch/repeated-people';

export function treeAlerts(family: Family, today: number): ReadonlyArray<TreeAlert> {
  const { documents, people } = family;
  const lives = people.map((person) => knownLife(person));
  const livesById = new Map(lives.map((life) => [life.person.id, life]));
  const ownAlerts = lives.flatMap((life) =>
    [lifeAlerts(life, today), parentAlerts(life, livesById), coupleAlerts(life, livesById)].flat(),
  );
  return [
    ownAlerts,
    siblingAlerts(lives),
    repeatedPeople(lives),
    documents.flatMap((document) => documentAlerts(document, livesById)),
  ]
    .flat()
    .filter((alert) => !isExplained(alert, family));
}
