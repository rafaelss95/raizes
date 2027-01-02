import type { FilterField } from '#source/client/controls/filter-panel';
import { viewState } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { choicesIn } from '#source/client/controls/filter-choices';
import { traitLook } from '#source/client/controls/trait-options';
import { isGuest } from '#source/client/family/family-store';
import { TraitKind } from '#source/client/family/person-traits';

const familyKinds = new Set([TraitKind.DOCUMENTS, TraitKind.NEWS]);

export function traitField(kind: TraitKind, name: string): FilterField {
  const look = traitLook(kind);
  const options = isGuest() && familyKinds.has(kind) ? [] : look.options;
  return {
    ...look,
    choose: (choices): void =>
      changeFilter(() => {
        const values = options.map(({ value }) => value);
        const chosen = choices == null ? null : choicesIn(choices, values);
        viewState.traits = { ...viewState.traits, [kind]: chosen };
      }),
    chosen: () => viewState.traits[kind],
    name,
    options,
  };
}

export function traitFieldsOf(kinds: ReadonlyArray<TraitKind>): ReadonlyArray<FilterField> {
  return kinds.map((kind) => traitField(kind, `${kind}-trait`));
}
