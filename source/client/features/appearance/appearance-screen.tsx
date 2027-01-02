import type { ReactNode } from 'react';
import { useState } from 'react';
import { chosenTextSize, chooseTextSize } from '#source/client/controls/text-size-choice';
import { currentChoice, ThemeChoice } from '#source/client/controls/theme';
import { chooseTheme } from '#source/client/controls/theme-choice';
import { DeviceIcon, MoonIcon, SunIcon } from '#source/client/design-system/icon';
import { LetterSize, PictureChoice } from '#source/client/design-system/picture-choice';
import { WindowLook } from '#source/client/design-system/window-shell';
import { PageWindow } from '#source/client/features/common/page-window';
import { TextSize } from '#source/client/page/text-size';
import { pageCopy } from '#source/client/texts/page-texts';

const sizeOptions = [
  { label: pageCopy.textSizeNormal, letterSize: LetterSize.NORMAL, value: TextSize.NORMAL },
  { label: pageCopy.textSizeLarge, letterSize: LetterSize.LARGE, value: TextSize.LARGE },
  { label: pageCopy.textSizeLargest, letterSize: LetterSize.LARGEST, value: TextSize.LARGEST },
].map(({ label, letterSize, value }) => ({
  label,
  picture: <PictureChoice.Letter size={letterSize}>{pageCopy.textSizeLetter}</PictureChoice.Letter>,
  value,
}));
const themeOptions = [
  { label: pageCopy.themeDevice, picture: <DeviceIcon />, value: ThemeChoice.DEVICE },
  { label: pageCopy.themeLight, picture: <SunIcon />, value: ThemeChoice.LIGHT },
  { label: pageCopy.themeDark, picture: <MoonIcon />, value: ThemeChoice.DARK },
];

export function AppearanceScreen(): ReactNode {
  const [theme, setTheme] = useState(currentChoice);
  const [textSize, setTextSize] = useState(chosenTextSize);
  return (
    <PageWindow look={WindowLook.PLAIN} title={pageCopy.appearance}>
      <PictureChoice.Root>
        <PictureChoice.Setting
          chosen={theme}
          onChoose={(choice) => {
            chooseTheme(choice);
            setTheme(choice);
          }}
          options={themeOptions}
          title={pageCopy.theme}
        />
        <PictureChoice.Setting
          chosen={textSize}
          onChoose={(size) => {
            chooseTextSize(size);
            setTextSize(size);
          }}
          options={sizeOptions}
          title={pageCopy.textSize}
        />
      </PictureChoice.Root>
    </PageWindow>
  );
}
