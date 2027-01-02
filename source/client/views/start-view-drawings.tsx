import type { ReactNode } from 'react';
import type {
  FaceFlight,
  FanLook,
  GenerationsLook,
  PortraitLook,
} from '#source/client/views/view-drawings';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { FlyingFace } from '#source/client/design-system/reading/flying-face';
import { familySideColor } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { photoAddress } from '#source/client/photos/person-photos';
import { FanDrawing } from '#source/client/tree/fan/fan-drawing';
import { FamilyPortrait } from '#source/client/views/family-portrait';
import { familyButtons } from '#source/client/views/fan-families';
import { FanFamilyButtons } from '#source/client/views/fan-family-buttons';
import { Generations } from '#source/client/views/generation-sections';
import { setViewDrawings } from '#source/client/views/view-drawings';

export function startViewDrawings(): void {
  registerPageActions({ redrawView: () => pageAction('render')(true) });
  setViewDrawings({ faces, fan, fanFamilies, generations, portrait });
}

function faces(flights: ReadonlyArray<FaceFlight>): ReactNode {
  return flights.map(({ arrival, delay, departure, duration, id }) => (
    <FlyingFace
      arrival={arrival}
      color={familySideColor(id)}
      delay={delay}
      departure={departure}
      duration={duration}
      key={id}
      letters={initials(personOf(id).name)}
      photo={photoAddress(id)}
    />
  ));
}

function fan({ layout, litIds, selectedId }: FanLook): ReactNode {
  const isEveryone = layout.grandparents.filter((id) => id != null).length === litIds.length;
  return (
    <FanDrawing
      layout={layout}
      litIds={isEveryone ? null : new Set(litIds)}
      selectedId={selectedId}
    />
  );
}

function fanFamilies({ layout, litIds }: FanLook): ReactNode {
  return <FanFamilyButtons buttons={familyButtons(layout.grandparents)} litIds={litIds} />;
}

function generations({ currentLevel, list }: GenerationsLook): ReactNode {
  return <Generations currentLevel={currentLevel} list={list} />;
}

function portrait({ id, isEntering }: PortraitLook): ReactNode {
  return <FamilyPortrait id={id} isEntering={isEntering} />;
}
