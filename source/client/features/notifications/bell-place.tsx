import { showIn } from '#source/client/app/react-root';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { Bell } from '#source/client/features/notifications/bell';

export function showBell(place: HTMLElement): void {
  const isFocused = document.activeElement?.closest('[data-element="bell"]') != null;
  showIn(
    place,
    <MotionScope>
      <Bell />
    </MotionScope>,
  );
  if (isFocused) {
    place.querySelector('button')?.focus({ preventScroll: true });
  }
}
