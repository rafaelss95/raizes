import type { ReactNode } from 'react';
import { span as MovingText } from 'motion/react-m';
import { smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/animated-text.css';

const away = { filter: 'blur(6px)', opacity: 0, y: 14 } as const;
const settled = { filter: 'blur(0px)', opacity: 1, y: 0 } as const;
const settling = { duration: 0.62, ease: smoothEasing } as const;

export function AnimatedText({ text }: AnimatedTextProps): ReactNode {
  const isStill = useMotionReduced();
  return text.length === 0 ? null : (
    <MovingText
      animate={settled}
      className="animated-text"
      initial={isStill ? false : away}
      key={text}
      transition={settling}
    >
      {text}
    </MovingText>
  );
}

type AnimatedTextProps = { text: string };
