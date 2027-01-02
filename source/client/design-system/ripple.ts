const BRIGHTNESS = 0.8;
const REACH = 1.12;
const SPREADING_SHARE = 0.6;
export const ripple = { opacity: [BRIGHTNESS, 0, 0], scale: [1, REACH, REACH] };
export const rippling = {
  duration: 2.4,
  ease: 'easeOut' as const,
  repeat: Infinity,
  times: [0, SPREADING_SHARE, 1],
};
