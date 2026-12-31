import type { AccessChange } from '#source/infrastructure/access-log';
import type { Permissions } from '#source/infrastructure/profile-permissions';
import { accessProfileTexts } from '#source/client/texts/access-texts';
import { reservedReachTexts, switchTexts } from '#source/client/texts/profile-texts';
import { AccessAction } from '#source/infrastructure/access-log';
import { accessProfileOrNull } from '#source/infrastructure/access-profile';
import { switchNames } from '#source/infrastructure/profile-permissions';

export const accessLogTexts = {
  empty: 'Nenhuma mudança ainda. A partir de agora, cada uma fica registrada aqui.',
  title: 'Registro',
};
export function accessChangeText(
  { action, after, before, value }: AccessChange,
  personName: string | null,
): string {
  const profile = profileText(value);
  switch (action) {
    case AccessAction.ADDED:
      return `Entrou na lista como ${profile}`;
    case AccessAction.LINKED:
      return personName == null ? 'Ficou sem pessoa na árvore' : `Ligado a ${personName}`;
    case AccessAction.PERMISSIONS:
      return before == null || after == null ? '' : permissionChanges(before, after).join('. ');
    case AccessAction.PROFILE:
      return `Passou a ser ${profile}`;
    case AccessAction.REMOVED:
      return 'Perdeu o acesso';
  }
}

export function changedProfileText(name: string): string {
  return `Perfil ${profileText(name)}`;
}

function permissionChanges(before: Permissions, after: Permissions): ReadonlyArray<string> {
  const switches = switchNames.flatMap((name) =>
    before[name] === after[name]
      ? []
      : [`${after[name] ? 'Ligou' : 'Desligou'} "${switchTexts[name].label}"`],
  );
  const reserved =
    before.reservedReach === after.reservedReach
      ? []
      : [`Reservados: ${reservedReachTexts[after.reservedReach].toLowerCase()}`];
  return [switches, reserved].flat();
}

function profileText(value: string): string {
  const profile = accessProfileOrNull(value);
  return profile == null ? value : accessProfileTexts[profile];
}
