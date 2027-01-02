import { Store } from '#source/client/app/store';

export const legendState = new Store<LegendState>({ isOpen: false });

type LegendState = { isOpen: boolean };
