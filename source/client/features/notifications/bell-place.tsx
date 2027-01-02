import { fillSlot, PageSlot } from '#source/client/app/page-slots';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { Bell } from '#source/client/features/notifications/bell';

export function showBell(): void {
  fillSlot(
    PageSlot.BELL,
    <MotionScope>
      <Bell />
    </MotionScope>,
  );
}
