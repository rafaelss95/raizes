import type { ReactNode } from 'react';
import { useFamily, useViewState } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { Reach, ViewId } from '#source/client/app/view-state';
import { hasConfirmationFilter } from '#source/client/controls/confirmation-filter';
import {
  chooseBranches,
  chooseConfirmations,
  chooseReach,
  chosenBranchesText,
} from '#source/client/controls/filter-selects';
import { traitFieldsOf } from '#source/client/controls/trait-fields';
import { FilterGroupLook } from '#source/client/design-system/filter-group';
import { HelpNote } from '#source/client/design-system/help-note';
import { MultipleSelect, Select } from '#source/client/design-system/select';
import { SideDrawer } from '#source/client/design-system/side-drawer';
import { Paragraph } from '#source/client/design-system/typography';
import { newPeople } from '#source/client/family/new-items';
import { firmestFirst } from '#source/client/family/path-level';
import { TraitKind } from '#source/client/family/person-traits';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { HelpLabel } from '#source/client/features/common/help';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { confirmationsText, controlsCopy } from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const collator = new Intl.Collator('pt-BR');
const confirmationOptions = firmestFirst.map((level) => ({
  text: confidenceTexts.shortLevels[level],
  value: level,
}));
const confirmationTerms = [
  { meaning: pageCopy.confirmationDocumentTooltip, term: pageCopy.confirmationDocumentTerm },
  { meaning: pageCopy.confirmationFamilyTooltip, term: pageCopy.confirmationFamilyTerm },
  {
    meaning: pageCopy.confirmationVeryProbableTooltip,
    term: pageCopy.confirmationVeryProbableTerm,
  },
  { meaning: pageCopy.confirmationProbableTooltip, term: pageCopy.confirmationProbableTerm },
] as const;
const firstKinds = [TraitKind.DOCUMENTS, TraitKind.ERAS, TraitKind.PLACES, TraitKind.NEWS] as const;
const lastKinds = [TraitKind.LIVES, TraitKind.SURNAMES] as const;
const reachOptions = [
  { text: pageCopy.reachDirect, value: Reach.DIRECT },
  { text: pageCopy.reachSiblings, value: Reach.SIBLINGS },
  { text: pageCopy.reachGreatUncles, value: Reach.GREAT_UNCLES },
  { text: pageCopy.reachComplete, value: Reach.COMPLETE },
] as const;
const reachTerms = [
  { meaning: pageCopy.reachDirectTooltip, term: pageCopy.reachDirectTerm },
  { meaning: pageCopy.reachSiblingsTooltip, term: pageCopy.reachSiblingsTerm },
  { meaning: pageCopy.reachGreatUnclesTooltip, term: pageCopy.reachGreatUnclesTerm },
  { meaning: pageCopy.reachCompleteTooltip, term: pageCopy.reachCompleteTerm },
] as const;
const reachViews = new Set<ViewId>([ViewId.CANOPY, ViewId.FAMILY, ViewId.LINES]);

export function DrawerFields({ hasTraits }: DrawerFieldsProps): ReactNode {
  const hasReach = useViewState(({ view }) => reachViews.has(view));
  return (
    <>
      {hasReach ? <ReachField /> : null}
      <ConfirmationField />
      {hasTraits ? <TraitFields kinds={firstKinds} /> : null}
      <BranchesField />
      {hasTraits ? <TraitFields kinds={lastKinds} /> : null}
    </>
  );
}

function BranchesField(): ReactNode {
  const { branches } = useFamily();
  const chosen = useViewState((state) => state.branches);
  const options = branches
    .toSorted((one, other) => collator.compare(one.name, other.name))
    .map(({ id, name }) => ({ text: name, value: id }));
  const terms = branches.map(({ explanation, name }) => ({
    meaning: explanation,
    term: `${name}:`,
  }));
  return (
    <SideDrawer.Field>
      {({ id, labelId }) => (
        <>
          <HelpLabel label={pageCopy.branches} textId={labelId}>
            <Paragraph>{pageCopy.branchesTooltip}</Paragraph>
            <HelpNote.Terms terms={terms} />
            <Paragraph>{pageCopy.branchesSharedTooltip}</Paragraph>
          </HelpLabel>
          <MultipleSelect
            chosenText={chosenBranchesText(branches, chosen)}
            id={id}
            labelId={labelId}
            onChange={chooseBranches}
            onlyText={controlsCopy.onlyThis}
            options={options}
            values={chosen.length === branches.length ? null : chosen}
          />
        </>
      )}
    </SideDrawer.Field>
  );
}

function ConfirmationField(): ReactNode {
  const levels = useViewState(({ confirmations }) => confirmations);
  const isFiltered = hasConfirmationFilter(levels);
  return (
    <SideDrawer.Field>
      {({ id, labelId }) => (
        <>
          <HelpLabel label={pageCopy.confirmation} textId={labelId}>
            <Paragraph>{pageCopy.confirmationTooltip}</Paragraph>
            <HelpNote.Terms terms={confirmationTerms} />
            <Paragraph>{pageCopy.confirmationNote}</Paragraph>
          </HelpLabel>
          <MultipleSelect
            chosenText={isFiltered ? confirmationsText(levels) : controlsCopy.allBranches}
            id={id}
            labelId={labelId}
            onChange={chooseConfirmations}
            onlyText={controlsCopy.onlyThis}
            options={confirmationOptions}
            values={isFiltered ? levels : null}
          />
        </>
      )}
    </SideDrawer.Field>
  );
}

function ReachField(): ReactNode {
  const reach = useViewState((state) => state.reach);
  return (
    <SideDrawer.Field>
      {({ id, labelId }) => (
        <>
          <HelpLabel label={pageCopy.reach} textId={labelId}>
            <Paragraph>{pageCopy.reachTooltip}</Paragraph>
            <HelpNote.Terms terms={reachTerms} />
          </HelpLabel>
          <Select
            id={id}
            labelId={labelId}
            onChange={chooseReach}
            options={reachOptions}
            value={reach}
          />
        </>
      )}
    </SideDrawer.Field>
  );
}

function TraitFields({ kinds }: TraitFieldsProps): ReactNode {
  useFamily();
  useStore(newPeople.changes);
  useViewState(({ traits }) => traits);
  return (
    <FilterFields
      fields={traitFieldsOf(kinds)}
      look={FilterGroupLook.SPREAD}
      openFieldCount={kinds.length}
    />
  );
}

type DrawerFieldsProps = { hasTraits: boolean };

type TraitFieldsProps = { kinds: ReadonlyArray<TraitKind> };
