/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';

/**
 * A shadow: a bad habit drawn as the hero's opposite — ragged, faceless,
 * with only two red eyes. `strength` (0–1) is how much of it is left: it
 * cracks and fades as it is beaten. `defeated` dissolves it into smoke.
 */
export default function ShadowArt({
  strength = 1,
  defeated = false,
  className = '',
  title,
}: {
  strength?: number;
  defeated?: boolean;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, '');
  const s = Math.max(0, Math.min(1, strength));
  const opacity = defeated ? 0.28 : 0.45 + 0.55 * s;
  const cracks = defeated ? 0 : s < 0.25 ? 3 : s < 0.45 ? 2 : s < 0.65 ? 1 : 0;
  const crackPaths = ['M52 70 L58 84 L54 96 L60 112', 'M72 60 L66 76 L72 90', 'M40 110 L50 120 L46 136'].slice(0, cracks);
  return (
    <svg viewBox="0 0 120 180" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} style={{ opacity }}>
      <defs>
        <filter id={`b${id}`}><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={`g${id}`}>
          <feGaussianBlur stdDeviation="1.4" result="x" />
          <feMerge><feMergeNode in="x" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <radialGradient id={`r${id}`} cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#7f1d3a" stopOpacity={0.5 * (defeated ? 0.3 : s)} />
          <stop offset="1" stopColor="#7f1d3a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="180" fill={`url(#r${id})`} />
      <path d="M60 20 Q84 22 88 50 Q92 70 104 86 Q96 92 100 120 Q108 150 96 176 L80 160 L70 178 L60 158 L50 178 L40 160 L24 176 Q12 150 20 120 Q24 92 16 86 Q28 70 32 50 Q36 22 60 20Z" fill="#0b0610" stroke="#a21caf" strokeOpacity=".55" strokeWidth="1.2" filter={`url(#b${id})`} />
      <path d="M60 26 Q80 28 83 52 Q86 70 96 84 Q90 90 93 118 Q99 146 90 168 L78 154 L68 170 L60 152 L52 170 L42 154 L30 168 Q21 146 27 118 Q30 90 24 84 Q34 70 37 52 Q40 28 60 26Z" fill="#06030a" />
      <path d="M24 84 Q10 70 4 74 M96 84 Q110 70 116 74 M30 120 Q12 126 6 140 M90 120 Q108 126 114 140" stroke="#a21caf" strokeOpacity=".4" strokeWidth="2" fill="none" filter={`url(#b${id})`} />
      {crackPaths.map((d) => (
        <path key={d} d={d} stroke="#f0abfc" strokeOpacity=".55" strokeWidth=".8" fill="none" />
      ))}
      {defeated ? (
        [[30, 40, 10], [90, 30, 12], [20, 100, 9], [100, 90, 11], [60, 10, 8]].map(([x, y, r]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#2a1030" opacity=".5" filter={`url(#b${id})`} />
        ))
      ) : (
        <g filter={`url(#g${id})`} opacity={0.5 + 0.5 * s}>
          <ellipse cx="50" cy="52" rx="4" ry="2" fill="#ff3b5c" />
          <ellipse cx="70" cy="52" rx="4" ry="2" fill="#ff3b5c" />
        </g>
      )}
    </svg>
  );
}
