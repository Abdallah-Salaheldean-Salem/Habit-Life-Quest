/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { UserClass } from '../types';
import { HERO_VIEWBOX, heroMarkup, resolveLook } from '../data/classHeroes';
import { legendArt, legendGround } from '../data/legendArt';
import { LegendTiers } from '../utils/legends';
import { itemById, Slot } from '../data/armory';

/** Armory pieces to draw, each at its tempering tier (see data/armory). */
export type HeroGear = Partial<Record<Slot, { id: string; tier: number }>>;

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
  gear,
  aura,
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
  /** The Starting Fire beside the hero: 0 none … 5 eternal flame (see utils/armory). */
  fire?: number;
  /** Armory pieces worn on top of the hero. */
  gear?: HeroGear | null;
  /** A completed Armory set: a few motes of its colour orbit the hero. */
  aura?: string | null;
  bust?: boolean;
  idle?: boolean;
  /** Draw the coloured glow, rays and ground behind the hero. */
  backdrop?: boolean;
  className?: string;
  /** Accessible name; omit for a decorative hero. */
  title?: string;
}) {
  const base = resolveLook(cls, look);
  // A light mood can recolour the class light (Dawn Vigil Gold); the rest only add atmosphere.
  const mood = gear?.mood ? itemById(gear.mood.id) : null;
  const def = mood?.recolor ? { ...base, ...mood.recolor } : base;
  const id = useId().replace(/:/g, '');
  const ids = { glow: `g${id}`, sil: `s${id}`, bg: `b${id}`, rim: `r${id}`, blur: `x${id}`, clip: `c${id}` };
  const legend = tiers ? legendArt(def.id, tiers) : null;
  const ground = tiers ? legendGround(def.id, tiers) : null;
  const fill = (markup: string) => heroMarkup(markup, def, ids).replace(/#BLUR2/g, `#${ids.blur}`).replace(/#RIM/g, `#${ids.rim}`);
  const piece = (slot: Slot) => {
    const g = gear?.[slot];
    const item = g ? itemById(g.id) : null;
    return item && item.slot === slot ? fill(item.art(g!.tier)) : null;
  };
  const [cloak, weapon, finish, charm, relic, moodArt] = (['cloak', 'weapon', 'finish', 'charm', 'relic', 'mood'] as Slot[]).map(piece);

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
        <clipPath id={ids.clip}>
          <path d={def.outline} />
        </clipPath>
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
      {moodArt && mood?.moodLayer !== 'front' && <g data-gear="mood" dangerouslySetInnerHTML={{ __html: moodArt }} />}
      {aura && (
        <g data-aura className="hq-spin-slow" style={{ transformOrigin: '60px 92px' }}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            return <circle key={i} cx={(60 + 50 * Math.cos(a)).toFixed(1)} cy={(92 + 62 * Math.sin(a)).toFixed(1)} r="1.3" fill={aura} opacity=".85" filter={`url(#${ids.glow})`} />;
          })}
        </g>
      )}
      {/* Armory pieces behind the hero: cloak, then the back weapon. */}
      {cloak && <g data-gear="cloak" dangerouslySetInnerHTML={{ __html: cloak }} />}
      {/* Mirrored onto the left shoulder: most heroes hold their own weapon on the right. */}
      {weapon && <g data-gear="weapon" transform="translate(120 0) scale(-1 1)" dangerouslySetInnerHTML={{ __html: weapon }} />}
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
        {/* An armour finish never leaves the hero's own outline. */}
        {finish && <g data-gear="finish" clipPath={`url(#${ids.clip})`} dangerouslySetInnerHTML={{ __html: finish }} />}
        {charm && <g data-gear="charm" dangerouslySetInnerHTML={{ __html: charm }} />}
        {relic && <g data-gear="relic" dangerouslySetInnerHTML={{ __html: relic }} />}
      </g>
      {moodArt && mood?.moodLayer === 'front' && <g data-gear="mood" dangerouslySetInnerHTML={{ __html: moodArt }} />}
      {fire > 0 && (
        <g data-fire={fire}>
          <circle cx="22" cy="160" r={[0, 9, 15, 17, 20, 24][Math.min(fire, 5)]} fill={fire >= 4 ? '#fbbf24' : '#f97316'} opacity={fire >= 4 ? 0.2 : 0.14} filter={fire >= 4 ? `url(#${ids.blur})` : undefined} />
          {fire >= 3 ? (
            <>
              {/* brazier: a bowl on legs (iron, then gold) */}
              <path d="M15 172 L18 164 M29 172 L26 164" stroke={fire >= 4 ? '#d4af37' : '#475569'} strokeWidth="1.4" />
              <path d="M12 158 H32 Q31 166 22 166 Q13 166 12 158Z" fill={fire >= 4 ? '#8a6a12' : '#1f2937'} stroke={fire >= 4 ? '#d4af37' : '#64748b'} strokeWidth=".8" />
              <path className="hq-flicker" d={fire >= 5 ? 'M22 128 Q34 144 31 153 Q28 160 22 160 Q15 160 13 153 Q11 143 22 128Z' : 'M22 136 Q32 148 29.5 154 Q27 159 22 159 Q16.5 159 14.5 154 Q12.5 147 22 136Z'} fill={fire >= 5 ? '#fde68a' : '#f97316'} filter={`url(#${fire >= 4 ? ids.blur : ids.glow})`} />
              <path d="M22 146 Q26.5 152 26 155.5 Q24.5 159 22 159 Q19.5 159 18.5 155.5 Q18 151 22 146Z" fill={fire >= 5 ? '#ffffff' : '#fde68a'} />
              {[[17, 126, 0], [27, 120, 0.7], [21, 112, 1.4], ...(fire >= 4 ? [[30, 130, 0.4], [14, 118, 1.1]] : []), ...(fire >= 5 ? [[24, 104, 0.2], [18, 98, 0.9], [28, 110, 1.6]] : [])].map(([x, y, d]) => (
                <circle key={`${x}-${y}`} className="hq-twinkle" cx={x} cy={y} r=".8" fill="#fde68a" style={{ animationDelay: `${d}s` }} />
              ))}
              {fire >= 5 && <circle cx="22" cy="148" r="16" fill="none" stroke="#fde68a" strokeOpacity=".35" strokeWidth=".6" strokeDasharray="1.5 2.5" className="hq-pulse" />}
            </>
          ) : (
            <>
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
            </>
          )}
        </g>
      )}
    </svg>
  );
}
