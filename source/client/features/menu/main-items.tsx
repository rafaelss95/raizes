import type { ReactNode, Ref } from 'react';
import type { MenuIconName } from '#source/client/design-system/menu-icon-paths';
import { useStore } from '#source/client/app/use-store';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { menuState } from '#source/client/controls/menu-state';
import { DropMenu } from '#source/client/design-system/drop-menu';
import { AdminEntry } from '#source/client/features/menu/admin-items';
import { pageCopy } from '#source/client/texts/page-texts';

const SENT_SUGGESTIONS = 'suggestions';
const familyItems = [
  { icon: 'peopleList', opens: 'people', text: pageCopy.people },
  { icon: 'openBook', opens: 'archive', text: pageCopy.archive },
  { icon: 'bulb', opens: 'questions', text: pageCopy.questions },
  { icon: 'bars', opens: 'progress', text: pageCopy.progress },
  { icon: 'speech', isFamilyOnly: true, opens: 'recollection', text: pageCopy.recollection },
  { icon: 'tray', isFamilyOnly: true, opens: SENT_SUGGESTIONS, text: pageCopy.suggestions },
] as const;
const settingItems = [
  { icon: 'wideEye', opens: 'start', text: pageCopy.viewAs },
  { icon: 'halfCircle', opens: 'appearance', text: pageCopy.appearance },
  { icon: 'play', opens: 'presentation', text: pageCopy.presentation },
  { icon: 'information', opens: 'about', text: pageCopy.about },
] as const;
const storyItems = [
  { icon: 'house', opens: 'paths', text: pageCopy.beginning },
  { icon: 'book', isFamilyOnly: true, opens: 'book', text: pageCopy.book },
  { icon: 'page', opens: 'stories', text: pageCopy.stories },
  { icon: 'pin', opens: 'origins', text: pageCopy.origins },
  { icon: 'dots', opens: 'dots', text: pageCopy.dots },
  { icon: 'lifeLines', opens: 'lives', text: pageCopy.lives },
  { icon: 'cake', opens: 'dates', text: pageCopy.dates },
  { icon: 'letters', opens: 'glossary', text: pageCopy.glossary },
  { icon: 'download', opens: 'export', text: pageCopy.exportTree },
] as const;

export function MainItems({ adminRef }: MainItemsProps): ReactNode {
  const { hasSentSuggestions } = useStore(menuState);
  return (
    <>
      <ItemGroup items={storyItems} />
      <ItemGroup
        items={familyItems.filter(({ opens }) => hasSentSuggestions || opens !== SENT_SUGGESTIONS)}
      />
      <ItemGroup items={settingItems}>
        <AdminEntry entryRef={adminRef} />
      </ItemGroup>
    </>
  );
}

function ItemGroup({ children, items }: ItemGroupProps): ReactNode {
  return (
    <DropMenu.Group>
      {items.map(({ icon, isFamilyOnly, opens, text }) => (
        <DropMenu.Item
          icon={icon}
          isFamilyOnly={isFamilyOnly}
          key={opens}
          onPress={() => chooseMenuItem(opens)}
          opens={opens}
          text={text}
        >
          {opens === 'dates' ? <TodayText /> : null}
        </DropMenu.Item>
      ))}
      {children}
    </DropMenu.Group>
  );
}

function TodayText(): ReactNode {
  const { todayNote } = useStore(menuState);
  return todayNote.length === 0 ? null : <DropMenu.Today>{todayNote}</DropMenu.Today>;
}

type ItemGroupProps = { children?: ReactNode; items: ReadonlyArray<MainItem> };

type MainItem = { icon: MenuIconName; isFamilyOnly?: boolean; opens: string; text: string };

type MainItemsProps = { adminRef: Ref<HTMLButtonElement> };
