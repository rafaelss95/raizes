import { Store } from '#source/client/app/store';

export const limbsState = new Store<LimbsState>({ areAbsent: false, text: '' });

type LimbsState = { areAbsent: boolean; text: string };
