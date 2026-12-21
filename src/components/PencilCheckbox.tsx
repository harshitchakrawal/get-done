"use client";

import { useId } from "react";

type Props = {
  checked: boolean;
  onToggle: () => void;
  label: string;
};

/** A checkbox that looks drawn with a pencil: rough square, scribbled tick, no fill. */
export default function PencilCheckbox({ checked, onToggle, label }: Props) {
  const filterId = `pencil-${useId().replace(/:/g, "")}`;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="group/check relative h-9 w-9 shrink-0 text-ink transition-transform active:scale-90"
    >
      <svg viewBox="0 0 36 36" className="h-full w-full overflow-visible" fill="none" aria-hidden>
        <defs>
          {/* Slightly wobbly, grainy edges like graphite on paper */}
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" />
          </filter>
        </defs>

        <g filter={`url(#${filterId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Rough square: four separate strokes that overlap at the corners */}
          <g
            stroke="currentColor"
            strokeWidth="1.9"
            className="opacity-70 transition-opacity group-hover/check:opacity-100"
          >
            <path d="M6.2 7.4 C 12 6.6, 20 7.6, 29.4 6.8" />
            <path d="M29 6.1 C 29.7 13, 28.9 21, 29.5 29.6" />
            <path d="M30 29.2 C 22 30, 14 28.8, 6.6 29.7" />
            <path d="M7 30.2 C 6.2 22, 7.1 14, 6.4 6.3" />
            {/* a second, lighter pass on two sides, like a quick sketch */}
            <path d="M6.8 8.1 C 13 7.5, 21 8.3, 28.6 7.6" strokeWidth="0.8" className="opacity-60" />
            <path d="M28.4 7 C 29 14, 28.3 22, 28.8 28.9" strokeWidth="0.8" className="opacity-60" />
          </g>

          {/* Pencil tick: draws itself in, and overshoots the box like a real tick */}
          <path
            d="M10.5 18.5 C 12.5 20.5, 14.2 23, 15.6 26.2 C 19 18, 24.5 10.5, 34 2.8"
            stroke="currentColor"
            strokeWidth="2.8"
            pathLength={1}
            strokeDasharray="1"
            style={{
              strokeDashoffset: checked ? 0 : 1,
              // hide fully when unchecked, or the round line-end leaves a dot
              opacity: checked ? 1 : 0,
              transition: checked
                ? "stroke-dashoffset 260ms ease-out"
                : "stroke-dashoffset 120ms ease-in, opacity 0s linear 120ms",
            }}
          />
        </g>
      </svg>
    </button>
  );
}
