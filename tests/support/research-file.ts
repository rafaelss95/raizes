const branch = {
  consulted: 'the wedding of 1955',
  known: 'He was born in 1930',
  missing: 'His parents.',
  names: 'Gil Lago, Gil do Lago',
  personId: 'grandfather',
  probable: '',
  proven: 'Gil, by his wedding.',
  reason: 'It names the parents',
  record: 'Baptism of Gil',
  where: 'Valley, 1930',
};
export const PAUSED_BRANCH_ID = 'bosque';
export const SEARCHED_BRANCH_ID = 'lago';
const branches = [
  { ...branch, checkedAt: '2020-01-01T00:00:00Z', id: SEARCHED_BRANCH_ID, name: 'Lago' },
  { ...branch, id: PAUSED_BRANCH_ID, isWaiting: true, name: 'Bosque', record: 'Nothing now' },
];

export function researchFile(): ResearchFile {
  return { default: JSON.stringify({ branches }) };
}

type ResearchFile = { default: string };
