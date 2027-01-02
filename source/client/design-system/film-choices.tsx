import type { ReactNode } from 'react';
import { button as MovingButton, p as MovingParagraph } from 'motion/react-m';
import { useId } from 'react';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { LineDrawing } from '#source/client/design-system/line-drawing';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum ChoiceIcon {
  BOOK = 'book',
  PAPER = 'paper',
  PEN = 'pen',
  TREE = 'tree',
}

export enum ChoiceLook {
  MAIN = 'main',
  PLAIN = 'plain',
}

const atOnce = { duration: 0 } as const;
const asking = { opacity: { duration: 0.5, ease: gentleEasing } } as const;
const offered = { opacity: 1, visibility: 'visible', y: 0 } as const;
const waiting = { opacity: 0, visibility: 'hidden', y: 12 } as const;
const offering = {
  opacity: { duration: 0.5, ease: gentleEasing },
  visibility: atOnce,
  y: { duration: 0.5, ease: smoothEasing },
} as const;
const choiceIcons = {
  [ChoiceIcon.BOOK]:
    'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.5 14 5 12 6.5zM12 6.5v13',
  [ChoiceIcon.PAPER]: 'M6 3.5h9l4 4v13H6zM15 3.5v4h4M9 12h7M9 16h5',
  [ChoiceIcon.PEN]: 'M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5zM14.5 6l3 3M12 20h8',
  [ChoiceIcon.TREE]:
    'M12 21v-9M12 15l-4-3M12 13l4-3M7 15a4 4 0 0 1-1.5-7.7A6 6 0 0 1 17.6 6.6 4.3 4.3 0 0 1 17 15z',
} as const satisfies Record<ChoiceIcon, string>;

export function FilmChoices({ choices, isOffered, question }: FilmChoicesProps): ReactNode {
  const questionId = useId();
  return (
    <>
      <MovingParagraph
        animate={{ opacity: Number(isOffered) }}
        aria-hidden={!isOffered}
        className="film-question"
        id={questionId}
        initial={false}
        transition={asking}
      >
        {question}
      </MovingParagraph>
      <fieldset aria-labelledby={questionId} className="film-choices">
        {choices.map((choice) => (
          <Choice choice={choice} isOffered={isOffered} key={choice.icon} />
        ))}
      </fieldset>
    </>
  );
}

function Choice({ choice, isOffered }: ChoiceProps): ReactNode {
  return (
    <MovingButton
      animate={isOffered ? offered : waiting}
      className="film-choice"
      data-look={choice.look}
      initial={false}
      onClick={() => choice.onPress()}
      transition={offering}
      type="button"
    >
      <LineDrawing className="film-choice-icon" path={choiceIcons[choice.icon]} />
      <span>
        <Words className="film-choice-title" tag={WordsTag.NAME}>
          {choice.title}
        </Words>
        <Words className="film-choice-hint" tag={WordsTag.NOTE}>
          {choice.hint}
        </Words>
      </span>
    </MovingButton>
  );
}

type ChoiceProps = { choice: FilmChoice; isOffered: boolean };

export type FilmChoice = {
  hint: string;
  icon: ChoiceIcon;
  look: ChoiceLook;
  onPress: () => void;
  title: string;
};

type FilmChoicesProps = {
  choices: ReadonlyArray<FilmChoice>;
  isOffered: boolean;
  question: string;
};
