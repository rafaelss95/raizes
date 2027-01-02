import type { Scene } from '#tests/screens/scenes';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { recollectionTexts } from '#source/client/texts/recollection-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { holding, pressing } from '#tests/screens/scene-steps';
import { PHONE_TAG } from '#tests/screens/screen-tags';

const puttingOff = pressing(recollectionTexts.later);
export const viewScenes = [
  { address: '?' },
  { address: '?view=family' },
  { address: '?view=generations' },
  { address: '?view=fan' },
  { address: '?view=lines' },
  { address: '?view=map' },
  { address: '?view=3d' },
  { address: '?view=map&place=sereno' },
  { address: '?view=map&places' },
  { address: '?view=map&off-map' },
  { address: '?view=map&route=line4' },
  { address: '?reach=siblings' },
  { address: '?reach=greatUncles', name: 'reach-great-uncles' },
  { address: '?reach=complete' },
  { address: '?view=lines&reach=siblings' },
  { address: '?view=lines&reach=complete' },
  { address: '?view=family&person=line4' },
  { address: '?person=line4' },
  { address: '?person=line1' },
  { address: '?person=line10' },
  { address: '?person=line9' },
  { address: '?person=sister' },
  { address: '?person=oldaunt' },
  { address: '?person=added-00000001' },
  { address: '?start=line8' },
  { address: '?branches=lago' },
  { address: '?confirmation=document,family,probable,very-probable' },
  { address: '?era=19&reach=complete' },
  { address: '?', name: 'menu', steps: [pressing('Menu')] },
  { address: '?', name: 'legend', steps: [puttingOff, pressing('Legenda')] },
  { address: '?view=lines', name: 'lines-legend', steps: [puttingOff, pressing('Legenda')] },
  { address: '?', name: 'card-menu', steps: [holding(/^Davi Lago, Pai/u)] },
  {
    address: '?',
    name: 'open-parents',
    steps: [puttingOff, pressing(pageShellTexts.frameTree), pressing('Abrir pais de Fausto')],
    tag: PHONE_TAG,
  },
  { address: '?', name: 'open-siblings', steps: [pressing('Abrir 2 irmãos de Davi')] },
  { address: '?', name: 'closed-children', steps: [pressing('Fechar 2 filhos de Alma')] },
  { address: '?', name: 'open-branches', steps: [puttingOff, pressing(treeCopy.openLimbs)] },
  {
    address: '?',
    name: 'couple',
    steps: [
      puttingOff,
      pressing(pageShellTexts.frameTree),
      pressing('Casados: Fausto Lago e Celina da Serra'),
    ],
  },
  { address: '?', name: 'whole-tree', steps: [puttingOff, pressing(pageShellTexts.frameTree)] },
  { address: '?person=line4', name: 'person-more', steps: [pressing('Mais')] },
  { address: '?person=line4', name: 'person-help', steps: [pressing('Ajuda: Número')] },
  { address: '?view=map', name: 'map-era', steps: [pressing(/^Época/u)] },
  { address: '?view=map', name: 'map-brazil', steps: [pressing(/^São Paulo$/u)] },
  { address: '?view=generations', name: 'generations-first', steps: [pressing('Pentavós (5ºs)')] },
] as const satisfies ReadonlyArray<Scene>;
