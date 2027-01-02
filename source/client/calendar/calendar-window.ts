import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { isGuest } from '#source/client/family/family-store';
import { CalendarScreen } from '#source/client/features/calendar/calendar-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startCalendar(): void {
  registerPageActions({ openCalendar: () => showWindow(WindowName.CALENDAR, '') });
  registerScreen({ canOpen: () => !isGuest(), name: WindowName.CALENDAR, screen: CalendarScreen });
}
