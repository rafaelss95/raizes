import type { FilterField } from '#source/client/controls/filter-panel';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { choicesIn } from '#source/client/controls/filter-choices';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { traitLook } from '#source/client/controls/trait-options';
import { isGuest } from '#source/client/family/family-store';
import { refreshNewPeople } from '#source/client/family/new-people';
import { TraitKind } from '#source/client/family/person-traits';

const familyKinds = new Set([TraitKind.DOCUMENTS, TraitKind.NEWS]);
const firstKinds = [TraitKind.DOCUMENTS, TraitKind.ERAS, TraitKind.PLACES, TraitKind.NEWS] as const;
const lastKinds = [TraitKind.LIVES, TraitKind.SURNAMES] as const;
const panels = [
  new FilterPanel('first-trait-fields', () => fieldsOf(firstKinds), firstKinds.length),
  new FilterPanel('last-trait-fields', () => fieldsOf(lastKinds), lastKinds.length),
];

export function startTraitFields(): void {
  registerPageActions({ drawTraitFields, syncTraitFields });
}

function drawTraitFields(): void {
  if (viewState.traits[TraitKind.NEWS] == null) {
    refreshNewPeople();
  }
  for (const panel of panels) {
    panel.draw();
  }
}

function syncTraitFields(): void {
  for (const panel of panels) {
    panel.sync();
  }
}

export function traitField(kind: TraitKind, name: string): FilterField {
  const look = traitLook(kind);
  const options = isGuest() && familyKinds.has(kind) ? [] : look.options;
  return {
    ...look,
    choose: (choices): void => {
      changeFilter(() => {
        const values = options.map(({ value }) => value);
        const chosen = choices == null ? null : choicesIn(choices, values);
        viewState.traits = { ...viewState.traits, [kind]: chosen };
      });
    },
    chosen: () => viewState.traits[kind],
    name,
    options,
  };
}

function fieldsOf(kinds: ReadonlyArray<TraitKind>): ReadonlyArray<FilterField> {
  return kinds.map((kind) => traitField(kind, `${kind}-trait`));
}
