import type { TreeChange } from '#source/client/tree-changes/change-types';

export type FormAnswer = FormChange | FormProblem;

type FormChange = { change: TreeChange; field: null; problem: null };

export type FormProblem = { change: null; field: string | null; problem: string };
