import { Store } from '#source/client/app/store';

export const PICTURE_FILES = 'image/*';
export const chosenFile = new Store<File | null>(null);
