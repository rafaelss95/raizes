import type { ReactNode } from 'react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import type { AccessPlace } from '#source/client/access/access-places';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { guestProfiles, newProfiles } from '#source/client/access/access-options';
import { readersFrom } from '#source/client/access/access-order';
import {
  LIST_SCREEN,
  NEW_SCREEN,
  placeBefore,
  placeIn,
  PlaceKind,
  screenIn,
} from '#source/client/access/access-places';
import { AccessReach } from '#source/client/access/access-state';
import {
  enterAccess,
  enterScreen,
  goTo,
  leaveAccess,
  refreshAccess,
  retryAccess,
  startVisit,
} from '#source/client/access/access-visit';
import { nameOf } from '#source/client/access/entry-name';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { ButtonLook, ButtonRow } from '#source/client/design-system/button';
import { WaitingArea } from '#source/client/design-system/loading';
import { SettingsButton } from '#source/client/design-system/settings-button';
import { SettingsWindow } from '#source/client/design-system/settings-window';
import { AccessEntry, EntryFoot } from '#source/client/features/access/access-entry';
import { ACCESS_FORM_ID, AccessForm } from '#source/client/features/access/access-form';
import { AccessList } from '#source/client/features/access/access-list';
import { AccessLog } from '#source/client/features/access/access-log';
import {
  ProfileFoot,
  ProfileList,
  ProfilePermissions,
} from '#source/client/features/access/access-profiles';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { setReservedReaders } from '#source/client/scenes/documents/reserved-readers';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts } from '#source/client/texts/access-texts';
import { profileTexts } from '#source/client/texts/profile-texts';

export function AccessScreen({ value }: ScreenProps): ReactNode {
  const visit = useVisit();
  const state = useStore(visit);
  const { emails, isLoaded, profiles, reach } = state;
  const place = placeIn(state, value);
  const shown = screenIn(state, value);
  const before = placeBefore(place);
  const isHidden = reach === AccessReach.NONE;
  const left = useLeftScreen(shown);
  useEffect(() => {
    if (isLoaded && reach === AccessReach.ALL) {
      setReservedReaders(readersFrom([...emails.values()], profiles));
    }
  }, [emails, isLoaded, profiles, reach]);
  useLayoutEffect(() => {
    if (shown === value) {
      enterScreen(visit, shown);
    } else {
      goTo(visit, shown);
    }
  }, [shown, value, visit]);
  return isHidden ? null : (
    <SettingsWindow
      back={
        before == null ? undefined : { label: accessTexts.back, onPress: () => goTo(visit, before) }
      }
      closeLabel={accessTexts.close}
      foot={isLoaded ? <PlaceFoot place={place} state={state} visit={visit} /> : null}
      isBusy={state.isBusy}
      mark={before == null ? <AdminBadge isOwnerOnly={reach === AccessReach.ALL} /> : null}
      place={shown}
      status={state.status}
      title={titleOf(place)}
    >
      <PlaceBody left={left} place={place} state={state} visit={visit} />
    </SettingsWindow>
  );
}

function FormFoot({ place }: FormFootProps): ReactNode {
  return (
    <SettingsButton formId={ACCESS_FORM_ID} look={ButtonLook.PRIMARY}>
      {titleOf(place)}
    </SettingsButton>
  );
}

function PlaceBody({ left, place, state, visit }: PlaceBodyProps): ReactNode {
  if (!state.isLoaded) {
    return state.hasFailed ? (
      <SettingsButton onPress={() => retryAccess(visit)}>{accessTexts.retry}</SettingsButton>
    ) : (
      <WaitingArea text={accessTexts.loading} />
    );
  }
  switch (place.kind) {
    case PlaceKind.ENTRY:
      return <AccessEntry entry={place.entry} key={place.entry.id} state={state} visit={visit} />;
    case PlaceKind.GUEST:
      return <AccessForm profiles={guestProfiles} state={state} visit={visit} />;
    case PlaceKind.LIST:
      return <AccessList left={left} state={state} visit={visit} />;
    case PlaceKind.LOG:
      return <AccessLog state={state} />;
    case PlaceKind.NEW:
      return <AccessForm profiles={newProfiles} state={state} visit={visit} />;
    case PlaceKind.PROFILE:
      return <ProfilePermissions name={place.profile} state={state} />;
    case PlaceKind.PROFILES:
      return <ProfileList left={left} state={state} visit={visit} />;
  }
}

function PlaceFoot({ place, state, visit }: PlaceProps): ReactNode {
  switch (place.kind) {
    case PlaceKind.ENTRY:
      return <EntryFoot entry={place.entry} state={state} visit={visit} />;
    case PlaceKind.GUEST:
      return <FormFoot place={place} />;
    case PlaceKind.LIST:
      return (
        <ButtonRow>
          <SettingsButton onPress={() => refreshAccess(visit)}>
            {accessTexts.refresh}
          </SettingsButton>
          <SettingsButton look={ButtonLook.PRIMARY} onPress={() => goTo(visit, NEW_SCREEN)}>
            {accessTexts.allow}
          </SettingsButton>
        </ButtonRow>
      );
    case PlaceKind.LOG:
      return null;
    case PlaceKind.NEW:
      return <FormFoot place={place} />;
    case PlaceKind.PROFILE:
      return <ProfileFoot name={place.profile} state={state} visit={visit} />;
    case PlaceKind.PROFILES:
      return null;
  }
}

function titleOf(place: AccessPlace): string {
  switch (place.kind) {
    case PlaceKind.ENTRY:
      return nameOf(place.entry);
    case PlaceKind.GUEST:
      return accessTexts.allowGuest;
    case PlaceKind.LIST:
      return accessTexts.title;
    case PlaceKind.LOG:
      return accessLogTexts.title;
    case PlaceKind.NEW:
      return accessTexts.allow;
    case PlaceKind.PROFILE:
      return accessProfileTexts[place.profile];
    case PlaceKind.PROFILES:
      return profileTexts.title;
  }
}

function useLeftScreen(shown: string): string {
  const [turn, setTurn] = useState({ left: LIST_SCREEN, shown });
  if (turn.shown === shown) {
    return turn.left;
  }
  setTurn({ left: turn.shown, shown });
  return turn.shown;
}

function useVisit(): AccessVisit {
  const visit = useMemo(() => startVisit(), []);
  useEffect(() => {
    enterAccess(visit).catch(ignoreFailure);
    return (): void => leaveAccess(visit);
  }, [visit]);
  return visit;
}

type FormFootProps = { place: AccessPlace };

type LeftScreen = { left: string };

type PlaceBodyProps = LeftScreen & PlaceProps;

type PlaceProps = { place: AccessPlace; state: AccessState; visit: AccessVisit };
