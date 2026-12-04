/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { UserClass } from '../types';
import { HERO_VIEWBOX, heroMarkup, resolveLook } from '../data/classHeroes';
import { legendArt, legendGround } from '../data/legendArt';
import { LegendTiers } from '../utils/legends';

/**
 * A class's hero: a dark silhouette backlit by the class's stat colour,
 * with light rays, a ground glow and its glowing signature item.
 * `bust` frames head and shoulders for small badges; `idle` makes the hero
 * breathe gently (off under reduced motion). With `tiers`, a look that has a
 * legend is drawn at those chapters (see data/legendArt).
 */
export default function ClassHero({
  cls,
  look,
  tiers,
  fire = 0,
  bust = false,
  idle = false,
  backdrop = true,
  className = '',
  title,
}: {
  cls: UserClass;
  /** Look id; falls back to the class default. */
  look?: string | null;
  /** Legend progress for this look; omit to draw the classic art. */
  tiers?: LegendTiers | null;
  /** The Starting Fire beside the hero: 0 none, 1 ember, 2 flame (see utils/journey). */
  fire?: 0 | 1 | 2;
  bust?: boolean;
  idle?: boolean;
  /** Draw the coloured glow, rays and ground behind the hero. */
  backdrop?: boolean;
  className?: string;
  /** Accessible name; omit for a decorative hero. */
  title?: string;
}) {
  const def = resolveLook(cls, look);
  const id = useId().replace(/:/g, '');
  const ids = { glow: `g${id}`, sil: `s${id}`, bg: `b${id}`, rim: `r${id}`, blur: `x${id}` };
  const legend = tiers ? legendArt(def.id, tiers) : null;
  const ground = tiers ? legendGround(def.id, tiers) : null;
  const fill = (markup: string) => heroMarkup(markup, def, ids).replace(/#BLUR2/g, `#${ids.blur}`).replace(/#RIM/g, `#${ids.rim}`);

  return (
    <svg
      viewBox={bust ? def.bust : HERO_VIEWBOX}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title ? `${title}. ${def.alt}` : undefined}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={ids.bg} cx="50%" cy="38%" r="60%">
          <stop offset="0" stopColor={def.color} stopOpacity=".55" />
          <stop offset=".55" stopColor={def.color} stopOpacity=".12" />
          <stop offset="1" stopColor={def.color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={def.light} />
          <stop offset=".6" stopColor={def.color} stopOpacity=".7" />
          <stop offset="1" stopColor={def.color} stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={ids.sil} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1c34" />
          <stop offset="1" stopColor="#07070f" />
        </linearGradient>
        <filter id={ids.glow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={ids.blur} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {backdrop && (
        <>
          <rect width="120" height="180" fill={`url(#${ids.bg})`} />
          <g opacity=".18" fill={def.light} className={idle ? 'hero-rays' : undefined}>
            <path d="M60 50 L20 0 H34Z" />
            <path d="M60 50 L52 0 H68Z" />
            <path d="M60 50 L86 0 H100Z" />
          </g>
          <ellipse cx="60" cy={ground?.cy ?? 171} rx={ground?.rx ?? 42} ry={ground?.ry ?? 5} fill={def.color} opacity={ground?.opacity ?? 0.35} />
        </>
      )}
      <g className={idle ? 'hero-idle' : undefined}>
        {/* Static, authored art from data/classHeroes and data/legendArt — never user input. */}
        {legend ? (
          <g dangerouslySetInnerHTML={{ __html: fill(legend) }} />
        ) : (
          <>
            {def.back && <g dangerouslySetInnerHTML={{ __html: fill(def.back) }} />}
            <path d={def.outline} fill={`url(#${ids.sil})`} stroke={`url(#${ids.rim})`} strokeWidth="1.3" strokeLinejoin="round" />
            <g dangerouslySetInnerHTML={{ __html: fill(def.detail) }} />
          </>
        )}
      </g>
      {fire > 0 && (
        <g data-fire={fire}>
          <circle cx="22" cy="160" r={fire === 2 ? 15 : 9} fill="#f97316" opacity=".14" />
          <path d="M11 172 L33 165 M11 165 L33 172" stroke="#3b2a1a" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="22" cy="168" rx="7" ry="2.6" fill="#f97316" opacity=".85" filter={`url(#${ids.glow})`} />
          {fire === 2 ? (
            <>
              <path className="hq-flicker" d="M22 146 Q30 157 28 163 Q26 169 22 169 Q17 169 16 163 Q15 156 22 146Z" fill="#f97316" filter={`url(#${ids.glow})`} />
              <path d="M22 154 Q26 160 25.5 164 Q24 168 22 168 Q19.5 168 19 164.5 Q18.5 159 22 154Z" fill="#fde68a" />
              <circle className="hq-twinkle" cx="18" cy="140" r=".8" fill="#fde68a" />
              <circle className="hq-twinkle" cx="27" cy="136" r=".7" fill="#fdba74" style={{ animationDelay: '.8s' }} />
            </>
          ) : (
            <circle className="hq-twinkle" cx="20" cy="164" r=".8" fill="#fde68a" />
          )}
        </g>
      )}
    </svg>
  );
}
