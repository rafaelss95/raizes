import type { ReactNode } from 'react';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { ActionSide, PanelAction } from '#source/client/design-system/panel-action';
import { Switch } from '#source/client/design-system/switch';
import {
  chooseEmailNews,
  emailNewsStore,
  testEmailNews,
} from '#source/client/notifications/email-news';
import { pageCopy } from '#source/client/texts/page-texts';

export function EmailChoice(): ReactNode {
  const { canTest, isOn, isSaving, isTesting } = useStore(emailNewsStore);
  return (
    <>
      <Switch
        hint={pageCopy.emailNewsHint}
        isDisabled={isSaving}
        isOn={isOn}
        label={pageCopy.emailNews}
        onChange={(isChosen) => {
          chooseEmailNews(isChosen).catch(ignoreFailure);
        }}
      />
      {canTest ? (
        <PanelAction
          isDisabled={isTesting}
          onPress={() => {
            testEmailNews().catch(ignoreFailure);
          }}
          side={ActionSide.START}
        >
          {pageCopy.emailNewsTest}
        </PanelAction>
      ) : null}
    </>
  );
}
