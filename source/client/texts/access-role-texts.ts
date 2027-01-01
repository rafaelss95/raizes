import { AccessProfile } from '#source/infrastructure/access-profile';

export const accessAnswerTexts = {
  failure: 'Não foi possível concluir agora. Tente novamente em instantes.',
};
export const accessProfileTexts = {
  [AccessProfile.ADMINISTRATOR]: 'Administrador',
  [AccessProfile.FAMILY]: 'Família',
  [AccessProfile.GUEST]: 'Visitante',
  [AccessProfile.OWNER]: 'Administrador principal',
} satisfies Record<AccessProfile, string>;
export const adminBadgeTexts = {
  administrators: 'Só administradores veem',
  soleAdministrator: 'Só você vê',
};
