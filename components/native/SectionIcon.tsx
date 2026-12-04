import type { ReactElement } from "react";

/**
 * Restrained line icons so no feature, step or comparison card is text-only.
 * Calm stroke work in the palette's accent — no photography, no loud color.
 * The icon is chosen from the card's own title, so a section the Studio adds
 * later still gets a fitting icon without a content change.
 */

const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function iconFor(title: string): ReactElement {
  const t = title.toLowerCase();
  if (/photo|image|galler|portrait/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.6" cy="10" r="1.7" />
        <path d="M4 17.5l5.2-4.8 3.4 3 3-2.6L21 17" />
      </svg>
    );
  if (/story|obituar|word|writ|draft|biograph/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1z" />
        <path d="M14.5 6.5l3 3" />
      </svg>
    );
  if (/service|funeral|date|place|event|arrange|detail/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <rect x="3.5" y="5" width="17" height="15" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4" />
        <circle cx="12" cy="14.5" r="1.6" />
      </svg>
    );
  if (/candle|flame|light|wall|remember/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M12 3.5c2.2 2.6 3.2 4.3 3.2 5.8a3.2 3.2 0 11-6.4 0c0-1.5 1-3.2 3.2-5.8z" />
        <rect x="9" y="14" width="6" height="7" rx="1.6" />
      </svg>
    );
  if (/guestbook|condolen|message|sympath|sign/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v8a2.5 2.5 0 01-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 014 14.5v-8z" />
        <path d="M8 9h8M8 12.5h5" />
      </svg>
    );
  if (/privac|invite|password|protect|control/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M12 3.5l7 2.5v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6l7-2.5z" />
        <path d="M9.2 12.2l2 2 3.6-3.8" />
      </svg>
    );
  if (/share|link|permanent|url|publish/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1.6 1.6" />
        <path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1.6-1.6" />
      </svg>
    );
  if (/free|price|pay|one-time|cost|subscription|advertis|no account|sign/.test(t))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
        <path d="M4 7.5A2.5 2.5 0 016.5 5h11A2.5 2.5 0 0120 7.5v9a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5v-9z" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M4 10.5h4M16 13.5h4" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...S}>
      <path d="M12 3.5c4.5 3.8 6.8 6.9 6.8 9.7A6.8 6.8 0 015.2 13.2c0-2.8 2.3-5.9 6.8-9.7z" />
      <path d="M9 15.5c1.4 1.4 2.9 2 4.6 1.6" />
    </svg>
  );
}

export function SectionIcon({ title, inline }: { title: string; inline?: boolean }) {
  return (
    <span className={inline ? "card-icon card-icon-inline" : "card-icon"} aria-hidden="true">
      {iconFor(title)}
    </span>
  );
}
