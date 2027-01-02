import type { ReactNode } from 'react';
import { div as MovingBlock, img as MovingPicture } from 'motion/react-m';
import { Pressable } from '#source/client/design-system/button';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/story-film.css';

export enum StoryActionLook {
  MAIN = 'main',
  PLAIN = 'plain',
}

const INK_HEIGHT_IN_PIXELS = 120;
const INK_WIDTH_IN_PIXELS = 600;
const PHOTO_SIDE_IN_PIXELS = 104;
const STROKE_DELAY_IN_SECONDS = 0.3;
const STROKE_IN_SECONDS = 1.5;
const actionClasses = {
  [StoryActionLook.MAIN]: 'story-film-action story-film-action-main',
  [StoryActionLook.PLAIN]: 'story-film-action',
} satisfies Record<StoryActionLook, string>;
const away = { opacity: 0, transform: 'translateY(10px)' } as const;
const settled = { opacity: 1, transform: 'translateY(0px)' } as const;
const settling = { duration: 0.5, ease: smoothEasing } as const;
const unwritten = { clipPath: 'inset(-10% 100% -10% 0%)' } as const;
const written = { clipPath: 'inset(-10% 0% -10% 0%)' } as const;

function StoryAction(props: StoryActionProps): ReactNode {
  return props.isHidden === true ? null : (
    <Pressable className={actionClasses[props.look]} onPress={props.onPress}>
      {props.children}
    </Pressable>
  );
}

function StoryActions({ children }: StoryPartProps): ReactNode {
  return <div className="story-film-actions">{children}</div>;
}

function StoryAhead({ pictures }: StoryAheadProps): ReactNode {
  return (
    <div aria-hidden="true" className="story-film-ahead">
      {pictures.map((picture) => (
        <img
          alt=""
          height={INK_HEIGHT_IN_PIXELS}
          key={picture}
          src={picture}
          width={INK_WIDTH_IN_PIXELS}
        />
      ))}
    </div>
  );
}

function StoryInk({ description, pictures }: StoryInkProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <div className="story-film-ink">
      {pictures.map((picture, order) => (
        <MovingPicture
          alt={order === 0 ? description : ''}
          animate={written}
          className="story-film-ink-line"
          height={INK_HEIGHT_IN_PIXELS}
          initial={isStill ? false : unwritten}
          key={picture}
          src={picture}
          transition={{
            delay: STROKE_DELAY_IN_SECONDS + order * STROKE_IN_SECONDS,
            duration: STROKE_IN_SECONDS,
            ease: gentleEasing,
          }}
          width={INK_WIDTH_IN_PIXELS}
        />
      ))}
    </div>
  );
}

function StoryInkList({ inks }: StoryInkListProps): ReactNode {
  return (
    <ul className="story-film-inks">
      {inks.map(({ description, key, pictures }) => (
        <li key={key}>
          <img
            alt={description}
            className="story-film-small-ink"
            height={INK_HEIGHT_IN_PIXELS}
            src={pictures.at(-1)}
            width={INK_WIDTH_IN_PIXELS}
          />
        </li>
      ))}
    </ul>
  );
}

function StoryKinship({ children }: StoryTextProps): ReactNode {
  return (
    <Words className="story-film-kinship" tag={WordsTag.PARAGRAPH}>
      {children}
    </Words>
  );
}

function StoryNote({ children }: StoryTextProps): ReactNode {
  return (
    <Words className="story-film-note" tag={WordsTag.PARAGRAPH}>
      {children}
    </Words>
  );
}

function StoryPage({ children }: StoryPartProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <div aria-live="polite" className="story-film-stage">
      <MovingBlock
        animate={settled}
        className="story-film-page"
        initial={isStill ? false : away}
        transition={settling}
      >
        {children}
      </MovingBlock>
    </div>
  );
}

function StoryPaper({ children }: StoryPartProps): ReactNode {
  return <div className="story-film-paper">{children}</div>;
}

function StoryPhoto({ address, description }: StoryPhotoProps): ReactNode {
  return (
    <img
      alt={description}
      className="story-film-photo"
      height={PHOTO_SIDE_IN_PIXELS}
      src={address}
      width={PHOTO_SIDE_IN_PIXELS}
    />
  );
}

function StoryProgress({ count, index }: StoryProgressProps): ReactNode {
  return (
    <div aria-hidden="true" className="story-film-progress">
      {[...Array.from({ length: count }).keys()].map((order) => (
        <span className="story-film-mark" data-lit={order <= index ? '' : undefined} key={order} />
      ))}
    </div>
  );
}

function StoryTitle({ children }: StoryTextProps): ReactNode {
  return (
    <Words className="story-film-title" tag={WordsTag.HEADING_3}>
      {children}
    </Words>
  );
}

function StoryYear({ children }: StoryTextProps): ReactNode {
  return (
    <Words className="story-film-year" tag={WordsTag.NAME}>
      {children}
    </Words>
  );
}

export const StoryFilm = {
  Action: StoryAction,
  Actions: StoryActions,
  Ahead: StoryAhead,
  Ink: StoryInk,
  InkList: StoryInkList,
  Kinship: StoryKinship,
  Note: StoryNote,
  Page: StoryPage,
  Paper: StoryPaper,
  Photo: StoryPhoto,
  Progress: StoryProgress,
  Title: StoryTitle,
  Year: StoryYear,
} as const;

type StoryActionProps = {
  children: string;
  isHidden?: boolean;
  look: StoryActionLook;
  onPress: () => void;
};

type StoryAheadProps = { pictures: ReadonlyArray<string> };

type StoryInkListProps = { inks: ReadonlyArray<StoryInkProps & StoryKey> };

type StoryInkProps = { description: string; pictures: ReadonlyArray<string> };

type StoryKey = { key: string };

type StoryPartProps = { children: ReactNode };

type StoryPhotoProps = { address: string; description: string };

type StoryProgressProps = { count: number; index: number };

type StoryTextProps = { children: string };
