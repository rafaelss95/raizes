import type { ReactNode } from 'react';

export function CameraMark(): ReactNode {
  return (
    <span className="photo-mark">
      <svg
        aria-hidden="true"
        fill="none"
        height="13"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
        width="13"
      >
        <path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" />
        <circle cx="12" cy="13" r="3.200" />
      </svg>
    </span>
  );
}

export function MapPin(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="place-pin"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z" />
      <circle cx="12" cy="10.200" r="2.300" />
    </svg>
  );
}

export function TallCross(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="deceased-icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.6"
      viewBox="0 0 12 18"
    >
      <path d="M6 1.5v15M1.5 6.2h9" />
    </svg>
  );
}
