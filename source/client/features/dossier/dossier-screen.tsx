import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { SelectOption } from '#source/client/design-system/select-types';
import type { Family } from '#source/client/family/family-types';
import type { DossierChoice } from '#source/client/scenes/dossier/dossier-people';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { useFamily } from '#source/client/app/use-page-state';
import { ButtonLook } from '#source/client/design-system/button';
import { FileDesk, FileStage } from '#source/client/design-system/file-desk';
import { RadioCards } from '#source/client/design-system/radio-cards';
import { Select } from '#source/client/design-system/select';
import { personOf } from '#source/client/family/family-store';
import { PageWindow } from '#source/client/features/common/page-window';
import { personOptions, personSearch } from '#source/client/features/common/person-choices';
import { useDossierFile } from '#source/client/features/dossier/use-dossier-file';
import { DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import { dossierChoices, DossierReach } from '#source/client/scenes/dossier/dossier-people';
import { dossierCountText, dossierTexts } from '#source/client/texts/dossier-texts';

const collator = new Intl.Collator('pt-BR');
const formats = Object.values(DossierFormat);
const formatLooks = {
  [DossierFormat.PDF]: ButtonLook.PRIMARY,
  [DossierFormat.ZIP]: ButtonLook.PLAIN,
} satisfies Record<DossierFormat, ButtonLook>;

export function DossierScreen({ value: personId }: ScreenProps): ReactNode {
  const choices = useMemo(() => dossierChoices(personId), [personId]);
  const [reach, setReach] = useState(DossierReach.PERSON);
  const [first] = choices;
  const choice = choices.find((each) => each.reach === reach) ?? first;
  if (choice != null && choice.reach !== reach) {
    setReach(choice.reach);
  }
  return (
    <PageWindow title={dossierTexts.title}>
      <FileDesk.Root>
        <PersonField personId={personId} />
        <FileDesk.Field label={dossierTexts.reach}>
          {(labelId) => (
            <RadioCards
              chosen={reach}
              labelId={labelId}
              onChoose={setReach}
              options={choices.map((each) => ({
                detail: dossierCountText(each.people.length, each.documents.length),
                text: each.title,
                value: each.reach,
              }))}
            />
          )}
        </FileDesk.Field>
        {choice == null ? null : (
          <FileDesk.Cards key={`${personId} ${choice.reach}`}>
            {formats.map((format) => (
              <FormatCard
                choice={choice}
                format={format}
                key={format}
                name={personOf(personId).name}
              />
            ))}
          </FileDesk.Cards>
        )}
      </FileDesk.Root>
    </PageWindow>
  );
}

function FormatCard({ choice, format, name }: FormatCardProps): ReactNode {
  const { handleCreate, made } = useDossierFile(format, { choice, name });
  const isEmpty =
    format === DossierFormat.ZIP && choice.documents.every(({ sheets }) => sheets.length === 0);
  return (
    <FileDesk.Card
      file={
        made ?? {
          isEmpty,
          stage: FileStage.WAITING,
          text: isEmpty ? dossierTexts.withoutDocuments : '',
        }
      }
      look={formatLooks[format]}
      onCreate={handleCreate}
      texts={{ ...dossierTexts[format], retry: dossierTexts.retry }}
    />
  );
}

function PersonField({ personId }: PersonFieldProps): ReactNode {
  const known = useFamily();
  const people = useMemo(() => personOptions(shownPeople(known)), [known]);
  return (
    <FileDesk.Field label={dossierTexts.person}>
      {(labelId) => (
        <Select
          id={`${labelId}-person`}
          labelId={labelId}
          onChange={(id) => openedWindow(WindowName.DOSSIER, id)}
          options={people}
          search={personSearch}
          value={personId}
        />
      )}
    </FileDesk.Field>
  );
}

function shownPeople({ people }: Family): ReadonlyArray<SelectOption> {
  return people
    .flatMap(({ id, isPlaceholder, name }) =>
      isPlaceholder === true ? [] : [{ text: name, value: id }],
    )
    .toSorted((one, other) => collator.compare(one.text, other.text));
}

type FormatCardProps = { choice: DossierChoice; format: DossierFormat; name: string };

type PersonFieldProps = { personId: string };
