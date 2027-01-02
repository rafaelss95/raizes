import { showIn } from '#source/client/app/react-root';
import { RecollectionCard } from '#source/client/features/recollections/recollection-card';
import { elementOf } from '#source/client/page/dom';

export function showRecollectionCard(): void {
  showIn(elementOf('recollection-card', HTMLElement), <RecollectionCard />);
}
