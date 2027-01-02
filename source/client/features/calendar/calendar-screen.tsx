import type { ReactNode } from 'react';
import { useLayoutEffect, useState } from 'react';
import type { CalendarLink } from '#source/client/calendar/calendar-client';
import { useStore } from '#source/client/app/use-store';
import { calendarDevice, CalendarDevice } from '#source/client/calendar/calendar-device';
import { calendarPages, subscriptionAddress } from '#source/client/calendar/calendar-pages';
import {
  addressOf,
  calendarStore,
  chooseMemories,
  copyAddress,
  readCalendarLink,
  sendToComputer,
} from '#source/client/calendar/calendar-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonLook, ButtonRow, ButtonSize } from '#source/client/design-system/button';
import { Guide } from '#source/client/design-system/guide';
import { LinkButton, LinkTarget } from '#source/client/design-system/link-button';
import { WaitingArea } from '#source/client/design-system/loading';
import { Switch, SwitchPlace } from '#source/client/design-system/switch';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { PageWindow } from '#source/client/features/common/page-window';
import {
  calendarDeviceTexts,
  calendarSteps,
  calendarTexts,
} from '#source/client/texts/calendar-texts';

const devices = [CalendarDevice.IPHONE, CalendarDevice.ANDROID, CalendarDevice.COMPUTER] as const;

export function CalendarScreen(): ReactNode {
  const [device, setDevice] = useState(() => calendarDevice(navigator));
  useLayoutEffect(() => {
    readCalendarLink().catch(ignoreFailure);
  }, []);
  return (
    <PageWindow
      foot={<MemoriesChoice />}
      height={WindowHeight.STEADY}
      title={calendarTexts.title}
      top={
        <Tabs
          chosen={device}
          label={calendarTexts.devices}
          onChoose={setDevice}
          tabs={devices.map((each) => ({ label: calendarDeviceTexts[each], value: each }))}
        />
      }
    >
      <CalendarBody device={device} />
    </PageWindow>
  );
}

function Actions({ device, link }: ActionsProps): ReactNode {
  const address = addressOf(link);
  switch (device) {
    case CalendarDevice.ANDROID:
      return (
        <Button
          look={ButtonLook.PRIMARY}
          onPress={() => {
            sendToComputer().catch(ignoreFailure);
          }}
          size={ButtonSize.ROOMY}
        >
          {calendarTexts.computerLink}
        </Button>
      );
    case CalendarDevice.COMPUTER:
      return (
        <>
          {calendarPages(address).map((page) => (
            <LinkButton
              address={page.address}
              key={page.text}
              size={ButtonSize.ROOMY}
              target={page.isNewTab ? LinkTarget.NEW_TAB : LinkTarget.HERE}
            >
              {page.text}
            </LinkButton>
          ))}
          <Button
            onPress={() => {
              copyAddress(link).catch(ignoreFailure);
            }}
            size={ButtonSize.ROOMY}
          >
            {calendarTexts.copy}
          </Button>
        </>
      );
    case CalendarDevice.IPHONE:
      return (
        <LinkButton
          address={subscriptionAddress(address)}
          look={ButtonLook.PRIMARY}
          size={ButtonSize.ROOMY}
        >
          {calendarTexts.apple}
        </LinkButton>
      );
  }
}

function CalendarBody({ device }: CalendarBodyProps): ReactNode {
  const { failure, link } = useStore(calendarStore);
  if (link != null) {
    return (
      <Guide.Root>
        <Guide.Steps texts={calendarSteps[device]} />
        <ButtonRow>
          <Actions device={device} link={link} />
        </ButtonRow>
        <Guide.Notes texts={calendarTexts.notes} />
      </Guide.Root>
    );
  }
  return failure == null ? (
    <WaitingArea text={calendarTexts.loading} />
  ) : (
    <WindowMessage
      retry={{
        label: calendarTexts.retry,
        onPress: () => {
          readCalendarLink().catch(ignoreFailure);
        },
      }}
      text={failure}
    />
  );
}

function MemoriesChoice(): ReactNode {
  const { link, savingMemories } = useStore(calendarStore);
  return (
    <Switch
      hint={calendarTexts.memoriesHint}
      isDisabled={link == null || savingMemories != null}
      isOn={savingMemories ?? link?.hasMemories === true}
      label={calendarTexts.memories}
      onChange={(hasMemories) => {
        chooseMemories(hasMemories).catch(ignoreFailure);
      }}
      place={SwitchPlace.FOOT}
    />
  );
}

type ActionsProps = { device: CalendarDevice; link: CalendarLink };

type CalendarBodyProps = { device: CalendarDevice };
