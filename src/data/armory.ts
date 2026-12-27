/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StatType, UserClass } from '../types';
import { LEGENDS } from '../utils/legends';
import { CLASS_LOOKS } from './classHeroes';

// ---------------------------------------------------------
// THE ARMORY — shared cosmetics every hero can wear, earned by real habits.
// Legend pieces stay with their own hero; the Armory only uses the layers
// that never change a hero's silhouette:
//   weapon  slung across the back (the hero's own weapon stays in hand)
//   finish  armour detail drawn inside the hero's own outline (clipped to it)
//   cloak   back props: mantles, rings, banners, wings
//   charm   front props: sashes, lanterns
// Art is 120×180 markup with the usual placeholders (LIGHT, COLOR, GLOW,
// BLUR2) and is authored here, never user input. `t` is the tempering tier
// (0–3): humble → earned → awakened (glow) → legendary (gold + bloom + motion).
// ---------------------------------------------------------

export type Slot = 'weapon' | 'finish' | 'cloak' | 'charm' | 'relic' | 'mood';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type Unlock =
  | { kind: 'start' }
  | { kind: 'shadows' | 'mastered' | 'perfectWeeks' | 'perfectDays' | 'level' | 'streak' | 'reflections' | 'renown'; n: number }
  | { kind: 'fire' | 'duels' | 'collection'; n: number }
  | { kind: 'relic'; lookId: string }
  | { kind: 'journey' }
  | { kind: 'legend' };

export interface Boons {
  might?: number;
  fortune?: number;
  ward?: number;
  resolve?: number;
}

export interface ArmoryItem {
  id: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  /** Quests of this stat temper it while it's equipped. */
  stat: StatType;
  unlock: Unlock;
  boons: Boons;
  blurb: string;
  art: (t: number) => string;
  /** Light moods only: drawn behind the hero, or over it (Voidwalker's fade). */
  moodLayer?: 'back' | 'front';
  /** Light moods only: replaces the class colours (Dawn Vigil Gold). */
  recolor?: { color: string; light: string };
}

const GOLD = '#d4af37';
const PALE = '#f3e5ab';
const f1 = (n: number) => n.toFixed(1);
const glowIf = (on: boolean) => (on ? ' filter="url(#GLOW)"' : '');

/** A straight blade from (x1,y1) to (x2,y2), w wide. */
function blade(x1: number, y1: number, x2: number, y2: number, w: number): string {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2);
  return `M${f1(x1)} ${f1(y1)} L${f1(x2 + nx)} ${f1(y2 + ny)} L${f1(x2 - nx)} ${f1(y2 - ny)}Z`;
}
const sparks = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r=".8" fill="${PALE}" class="hq-twinkle" style="animation-delay:${(i * 0.4).toFixed(1)}s"/>`).join('');

// The back-weapon axis: tip below the left hip, grip above the right shoulder.
const TIP: [number, number] = [26, 156];
const GUARD: [number, number] = [90, 30];

function backBlade(t: number, o: { w: number; fill: string; edge?: string; core?: string; guard: string; grip: string }): string {
  const edge = t >= 2 ? 'LIGHT' : o.edge ?? '#cbd5e1';
  const fill = t >= 3 ? GOLD : o.fill;
  const filt = t >= 3 ? ' filter="url(#BLUR2)"' : t >= 2 ? ' filter="url(#GLOW)"' : '';
  return (
    `<path d="${blade(TIP[0], TIP[1], GUARD[0], GUARD[1], o.w)}" fill="${fill}" stroke="${edge}" stroke-width=".5"${filt}/>` +
    (o.core ? `<path d="M${TIP[0] + 8} ${TIP[1] - 16} L${GUARD[0] - 4} ${GUARD[1] + 8}" stroke="${o.core}" stroke-width="1.2" class="hq-flicker"${glowIf(true)}/>` : '') +
    `<path d="M84 24 L96 36" stroke="${t >= 1 ? GOLD : o.guard}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M90 30 L99 17" stroke="${o.grip}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<circle cx="100" cy="15.5" r="2" fill="${t >= 1 ? GOLD : o.guard}"${glowIf(t >= 2)}/>` +
    (t >= 3 ? sparks([[34, 140], [46, 118], [60, 96], [74, 70]]) : '')
  );
}

/** Small tier flourishes shared by props. */
const trim = (t: number) => (t >= 3 ? GOLD : t >= 1 ? '#94a3b8' : '#64748b');

export const ARMORY: ArmoryItem[] = [
  // ---------------- Weapons (worn on the back) ----------------
  {
    id: 'iron-broadsword', name: 'Iron Broadsword', slot: 'weapon', rarity: 'common', stat: 'body', unlock: { kind: 'start' },
    boons: { might: 2, fortune: 1 }, blurb: 'Plain steel and a wooden grip. Every legend starts somewhere.',
    art: (t) => backBlade(t, { w: 5, fill: '#94a3b8', guard: '#64748b', grip: '#5c3a1a' }),
  },
  {
    id: 'shadowfang', name: 'Shadowfang Blades', slot: 'weapon', rarity: 'rare', stat: 'spirit', unlock: { kind: 'shadows', n: 1 },
    boons: { might: 2, fortune: 4 }, blurb: 'Twin daggers for the one who beat a shadow.',
    art: (t) => {
      const e = t >= 2 ? 'LIGHT' : '#cbd5e1';
      const f = t >= 3 ? GOLD : '#64748b';
      const filt = t >= 3 ? ' filter="url(#BLUR2)"' : t >= 2 ? ' filter="url(#GLOW)"' : '';
      return (
        `<path d="M30 92 Q34 60 28 30 L32 29 Q40 60 34 92Z" fill="${f}" stroke="${e}" stroke-width=".5"${filt}/>` +
        `<path d="M90 92 Q86 60 92 30 L88 29 Q80 60 86 92Z" fill="${f}" stroke="${e}" stroke-width=".5"${filt}/>` +
        `<path d="M26 30 H36 M84 30 H94" stroke="${trim(t)}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="M31 29 V20 M89 29 V20" stroke="#3b2a1a" stroke-width="2.4"/>` +
        (t >= 3 ? sparks([[24, 50], [96, 50], [30, 70]]) : '')
      );
    },
  },
  {
    id: 'runed-staff', name: 'Runed Astral Staff', slot: 'weapon', rarity: 'rare', stat: 'mind', unlock: { kind: 'mastered', n: 1 },
    boons: { might: 3, ward: 2 }, blurb: 'Earned by mastering a first skill. The crystal remembers.',
    art: (t) =>
      `<path d="M24 160 L94 14" stroke="${t >= 3 ? GOLD : '#5c3a1a'}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M94 14 Q86 10 88 2 M94 14 Q102 12 104 4" stroke="${trim(t)}" stroke-width="1.6" fill="none"/>` +
      `<g class="hq-float"><path d="M96 -2 L100 6 L96 12 L92 6Z" fill="LIGHT" opacity="${t >= 1 ? 1 : 0.7}" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/></g>` +
      (t >= 2 ? '<g fill="LIGHT" font-size="4" font-family="serif" opacity=".8"><text x="40" y="128">ᚠ</text><text x="58" y="92">ᚢ</text></g>' : ''),
  },
  {
    id: 'bloodmoon', name: 'Bloodmoon Greatsword', slot: 'weapon', rarity: 'epic', stat: 'body', unlock: { kind: 'perfectWeeks', n: 1 },
    boons: { might: 5, fortune: 3 }, blurb: 'Forged in a perfect week. A fire burns in its core.',
    art: (t) => backBlade(t, { w: 8, fill: '#1c1c34', edge: '#64748b', core: '#f97316', guard: GOLD, grip: '#3b2a1a' }),
  },
  {
    id: 'chain-censer', name: 'Chain-Censer Flail', slot: 'weapon', rarity: 'epic', stat: 'spirit', unlock: { kind: 'reflections', n: 30 },
    boons: { might: 4, fortune: 4 }, blurb: 'Thirty evenings at the Campfire, carried as embers.',
    art: (t) =>
      `<path d="M40 140 L92 26" stroke="#3b2a1a" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M92 26 Q104 40 102 60" stroke="${trim(t)}" stroke-width="1" stroke-dasharray="1.6 1" fill="none"/>` +
      `<circle cx="102" cy="66" r="6" fill="#14142a" stroke="${trim(t)}" stroke-width="1"/>` +
      `<circle cx="102" cy="66" r="3" fill="${t >= 2 ? 'LIGHT' : '#f97316'}" class="hq-flicker" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/>`,
  },
  {
    id: 'sovereign-halberd', name: 'Sovereign Halberd', slot: 'weapon', rarity: 'epic', stat: 'career', unlock: { kind: 'renown', n: 100 },
    boons: { might: 4, ward: 4 }, blurb: 'Carried by those whose Renown reached Silver.',
    art: (t) =>
      `<path d="M22 164 L96 10" stroke="#5c3a1a" stroke-width="2.4"/>` +
      `<path d="M86 30 Q102 26 104 12 Q96 20 90 18Z" fill="#94a3b8" stroke="${t >= 2 ? 'LIGHT' : '#cbd5e1'}" stroke-width=".6"${glowIf(t >= 2)}/>` +
      `<path d="M92 22 L84 16" stroke="#94a3b8" stroke-width="1.6"/>` +
      `<rect x="85" y="29" width="7" height="3" transform="rotate(-64 88 30)" fill="${GOLD}"${t >= 3 ? ' filter="url(#BLUR2)"' : ''}/>`,
  },
  {
    id: 'sunforged-claymore', name: 'Sunforged Claymore', slot: 'weapon', rarity: 'mythic', stat: 'body', unlock: { kind: 'renown', n: 700 },
    boons: { might: 7, fortune: 5 }, blurb: 'Obsidian Renown. A blade of morning light.',
    art: (t) =>
      `<path d="${blade(TIP[0], TIP[1], GUARD[0], GUARD[1], 7)}" fill="${GOLD}" filter="url(#BLUR2)"/>` +
      `<path d="M${TIP[0] + 6} ${TIP[1] - 12} L${GUARD[0] - 3} ${GUARD[1] + 6}" stroke="#fff" stroke-width=".8" opacity=".85"/>` +
      `<path d="M80 22 Q90 18 96 30 Q100 40 104 34 M80 22 Q84 34 96 36" stroke="${GOLD}" stroke-width="1.6" fill="none"/>` +
      `<path d="M90 30 L99 17" stroke="#3b2a1a" stroke-width="2.6"/>` +
      sparks(([[34, 140], [50, 112], [66, 84], [78, 58], [104, 26]] as [number, number][]).slice(0, 3 + Math.min(t, 2))),
  },

  // ---------------- Armour finishes (inside your own outline) ----------------
  {
    id: 'sellsword', name: 'Sellsword Brigandine', slot: 'finish', rarity: 'common', stat: 'body', unlock: { kind: 'start' },
    boons: { ward: 2, resolve: 2 }, blurb: 'Riveted cloth and a leather belt. Honest work.',
    art: (t) =>
      `<g stroke="COLOR" stroke-opacity=".45" stroke-width=".6">${[62, 70, 78, 86].map((y) => `<path d="M38 ${y} H82"/>`).join('')}</g>` +
      (t >= 1 ? `<g fill="${trim(t)}">${[62, 70, 78, 86].map((y) => `<circle cx="44" cy="${y}" r=".7"/><circle cx="76" cy="${y}" r=".7"/>`).join('')}</g>` : '') +
      `<path d="M36 100 H84 V104 H36Z" fill="#7c5a3a"/><rect x="57" y="99.5" width="6" height="5" rx="1" fill="none" stroke="${t >= 2 ? GOLD : '#94a3b8'}" stroke-width=".8"${glowIf(t >= 3)}/>`,
  },
  {
    id: 'ravencloak', name: 'Ravencloak Vestments', slot: 'finish', rarity: 'rare', stat: 'spirit', unlock: { kind: 'perfectDays', n: 2 },
    boons: { fortune: 2, ward: 3 }, blurb: 'Two perfect days. Feathers at the shoulder, straps across the heart.',
    art: (t) =>
      `<path d="M42 56 L78 100 M78 56 L42 100" stroke="COLOR" stroke-opacity=".6" stroke-width="1.4"/>` +
      `<circle cx="60" cy="78" r="2.2" fill="${t >= 2 ? 'LIGHT' : '#94a3b8'}"${glowIf(t >= 2)}/>` +
      `<g stroke="${t >= 3 ? GOLD : 'LIGHT'}" stroke-opacity="${t >= 1 ? 0.6 : 0.35}" stroke-width=".6" fill="none">${[0, 1, 2, 3].map((i) => `<path d="M${30 + i * 3} 58 q2 -6 5 -8"/><path d="M${90 - i * 3} 58 q-2 -6 -5 -8"/>`).join('')}</g>`,
  },
  {
    id: 'obsidian-bastion', name: 'Obsidian Bastion Plate', slot: 'finish', rarity: 'epic', stat: 'body', unlock: { kind: 'perfectWeeks', n: 2 },
    boons: { ward: 6, resolve: 4, might: 1 }, blurb: 'Two perfect weeks, set in angular plate.',
    art: (t) =>
      `<path d="M40 58 L60 92 L80 58" fill="none" stroke="COLOR" stroke-opacity=".6" stroke-width="1"/>` +
      `<path d="M44 58 L60 84 L76 58 M36 66 L48 66 M72 66 L84 66" fill="none" stroke="COLOR" stroke-opacity=".35" stroke-width=".7"/>` +
      `<path d="M36 100 H84 V104 H36Z" fill="#475569"/><rect x="56" y="99" width="8" height="6" rx="1" fill="${GOLD}"${t >= 3 ? ' filter="url(#BLUR2)"' : glowIf(t >= 2)}/>` +
      (t >= 1 ? '<path d="M60 92 V100" stroke="LIGHT" stroke-opacity=".5" stroke-width=".8"/>' : ''),
  },
  {
    id: 'gilded-seraph', name: 'Gilded Seraph Mail', slot: 'finish', rarity: 'epic', stat: 'mind', unlock: { kind: 'level', n: 6 },
    boons: { ward: 5, might: 2 }, blurb: 'Level 6. A gold diamond over a pale split tabard.',
    art: (t) =>
      `<path d="M52 60 H68 L66 150 H54Z" fill="#e5e7eb" opacity=".14"/>` +
      `<path d="M60 64 L67 76 L60 88 L53 76Z" fill="none" stroke="${GOLD}" stroke-width="1.2"${t >= 3 ? ' filter="url(#BLUR2)"' : glowIf(t >= 2)}/>` +
      (t >= 1 ? `<path d="M60 70 L63 76 L60 82 L57 76Z" fill="${t >= 2 ? 'LIGHT' : GOLD}"${glowIf(t >= 2)}/>` : ''),
  },
  {
    id: 'abyssal-dreadplate', name: 'Abyssal Dreadplate', slot: 'finish', rarity: 'legendary', stat: 'body', unlock: { kind: 'renown', n: 450 },
    boons: { ward: 7, might: 3 }, blurb: 'Platinum Renown. The ribs glow from within.',
    art: (t) =>
      `<g stroke="LIGHT" stroke-width=".9" fill="none" filter="url(#GLOW)" opacity="${t >= 1 ? 0.85 : 0.6}">${[64, 72, 80, 88].map((y) => `<path d="M60 ${y} Q50 ${y - 3} 42 ${y + 2} M60 ${y} Q70 ${y - 3} 78 ${y + 2}"/>`).join('')}</g>` +
      `<path d="M60 60 V94" stroke="LIGHT" stroke-width="1"${t >= 3 ? ' filter="url(#BLUR2)"' : ' filter="url(#GLOW)"'}/>` +
      `<path d="M36 100 H84 V104 H36Z" fill="#14142a" stroke="${GOLD}" stroke-width=".8"/>`,
  },
  {
    id: 'sovereign-aegis', name: 'Sovereign Aegis Plate', slot: 'finish', rarity: 'mythic', stat: 'spirit', unlock: { kind: 'legend', },
    boons: { ward: 8, resolve: 6, might: 3 }, blurb: 'For finishing a legend. A golden seal over the heart.',
    art: (t) =>
      `<circle cx="60" cy="76" r="8" fill="none" stroke="${GOLD}" stroke-width="1.2" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/>` +
      `<g stroke="${GOLD}" stroke-width=".9">${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<line x1="${f1(60 + 9.5 * Math.cos(a))}" y1="${f1(76 + 9.5 * Math.sin(a))}" x2="${f1(60 + 13 * Math.cos(a))}" y2="${f1(76 + 13 * Math.sin(a))}"/>`; }).join('')}</g>` +
      `<circle cx="60" cy="76" r="3" fill="LIGHT" filter="url(#GLOW)"/>` +
      `<path d="M34 56 Q46 50 52 56 M86 56 Q74 50 68 56 M36 62 Q46 57 51 62 M84 62 Q74 57 69 62" stroke="${GOLD}" stroke-opacity=".7" stroke-width=".8" fill="none"/>`,
  },

  // ---------------- Cloaks (behind the hero) ----------------
  {
    id: 'wolfpelt', name: 'Wolfpelt War Cloak', slot: 'cloak', rarity: 'rare', stat: 'body', unlock: { kind: 'mastered', n: 2 },
    boons: { ward: 3, resolve: 3 }, blurb: 'Two skills mastered. A ragged mantle against the cold.',
    art: (t) =>
      `<path d="M30 50 Q60 40 90 50 L100 96 L94 92 L96 118 L88 110 L86 130 L78 118 L72 132 L60 120 L48 132 L42 118 L34 130 L32 110 L24 118 L26 92 L20 96Z" fill="#1b1514" stroke="${t >= 3 ? GOLD : '#7c5a3a'}" stroke-width=".9"${t >= 3 ? ' filter="url(#GLOW)"' : ''}/>` +
      `<path d="M28 52 Q60 44 92 52" stroke="${t >= 1 ? '#d6d3c4' : '#7c5a3a'}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  },
  {
    id: 'ring-of-embers', name: 'Ring of Embers', slot: 'cloak', rarity: 'epic', stat: 'spirit', unlock: { kind: 'streak', n: 30 },
    boons: { fortune: 4, ward: 2 }, blurb: 'A 30-day streak, burning slowly behind you.',
    art: (t) =>
      `<g class="hq-spin-slow" style="transform-origin:60px 34px">` +
      `<circle cx="60" cy="34" r="22" fill="none" stroke="${t >= 3 ? GOLD : '#f97316'}" stroke-opacity=".45" stroke-width=".7" stroke-dasharray="2 3"/>` +
      Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<circle cx="${f1(60 + 22 * Math.cos(a))}" cy="${f1(34 + 22 * Math.sin(a))}" r="${i % 3 === 0 ? 1.6 : 1}" fill="${i % 3 === 0 && t >= 2 ? '#fde68a' : '#f97316'}"${i % 3 === 0 ? ' class="hq-flicker"' : ''}/>`; }).join('') +
      `</g>` + (t >= 3 ? '<circle cx="60" cy="34" r="22" fill="none" stroke="#fde68a" stroke-opacity=".35" stroke-width="2" filter="url(#BLUR2)"/>' : ''),
  },
  {
    id: 'war-banner', name: 'War Banner', slot: 'cloak', rarity: 'legendary', stat: 'career', unlock: { kind: 'perfectWeeks', n: 3 },
    boons: { might: 3, resolve: 5 }, blurb: 'Three perfect weeks. A standard planted behind you.',
    art: (t) =>
      `<path d="M24 170 V4" stroke="#64748b" stroke-width="1.6"/><circle cx="24" cy="3" r="1.8" fill="${GOLD}"${glowIf(t >= 2)}/>` +
      `<path d="M24 8 H48 L42 22 L48 36 H24Z" fill="#14142a" stroke="${GOLD}" stroke-width=".9"${t >= 3 ? ' filter="url(#GLOW)"' : ''}/>` +
      `<path d="M30 16 L36 22 L30 28" fill="none" stroke="${t >= 1 ? 'LIGHT' : 'COLOR'}" stroke-width="1.2"${glowIf(t >= 2)}/>`,
  },
  {
    id: 'astral-wings', name: 'Astral Wing Mantle', slot: 'cloak', rarity: 'mythic', stat: 'spirit', unlock: { kind: 'renown', n: 1000 },
    boons: { fortune: 6, ward: 6, might: 4 }, blurb: 'Grandmaster Renown. Dark wings edged in gold.',
    art: (t) =>
      [1, -1].map((sg) => {
        const X = (x: number) => f1(60 + sg * (x - 60));
        return `<path d="M${X(70)} 56 Q${X(96)} 20 ${X(118)} 12 Q${X(108)} 40 ${X(114)} 60 Q${X(100)} 58 ${X(106)} 80 Q${X(92)} 74 ${X(94)} 98 Q${X(84)} 86 ${X(74)} 84Z" fill="#07070f" stroke="${GOLD}" stroke-width="1" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/>` +
          `<path d="M${X(72)} 58 Q${X(96)} 30 ${X(114)} 16 M${X(74)} 66 Q${X(98)} 52 ${X(112)} 58 M${X(74)} 74 Q${X(92)} 70 ${X(102)} 78" stroke="${PALE}" stroke-opacity=".5" stroke-width=".5" fill="none"/>`;
      }).join(''),
  },

  // ---------------- Charms (in front) ----------------
  {
    id: 'travel-sash', name: 'Weathered Travel Sash', slot: 'charm', rarity: 'common', stat: 'spirit', unlock: { kind: 'start' },
    boons: { fortune: 1, resolve: 1 }, blurb: 'A plain sash for the road ahead.',
    art: (t) =>
      `<path d="M40 54 L46 52 L84 104 L78 108Z" fill="#e5e7eb" opacity="${t >= 1 ? 0.22 : 0.14}"/>` +
      `<circle cx="47" cy="60" r="1.8" fill="${t >= 3 ? GOLD : '#94a3b8'}"${glowIf(t >= 2)}/>`,
  },
  {
    id: 'soulbound-lantern', name: 'Soulbound Lantern', slot: 'charm', rarity: 'rare', stat: 'spirit', unlock: { kind: 'journey' },
    boons: { fortune: 3, ward: 3 }, blurb: 'The Starting Fire, carried at your hip. Yours after your first five days.',
    art: (t) =>
      `<g class="hq-bob"><path d="M14 92 Q18 86 22 92" stroke="${trim(t)}" stroke-width=".6" fill="none"/>` +
      `<path d="M13 94 H23 L22 106 H14Z" fill="#14142a" stroke="${t >= 1 ? GOLD : '#94a3b8'}" stroke-width=".8"/>` +
      `<path d="M18 97 Q21 101 19.5 103.5 Q18 105 16.5 103.5 Q15 101 18 97Z" fill="${t >= 2 ? 'LIGHT' : '#f97316'}" class="hq-flicker" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/></g>`,
  },

  {
    id: 'shadowbane-lantern', name: 'Shadowbane Lantern', slot: 'charm', rarity: 'legendary', stat: 'spirit', unlock: { kind: 'shadows', n: 25 },
    boons: { ward: 8, fortune: 2 }, blurb: 'Twenty-five shadows beaten. Its light is what they fear.',
    art: (t) =>
      `<g class="hq-bob"><path d="M14 90 Q18 84 22 90" stroke="${GOLD}" stroke-width=".7" fill="none"/>` +
      `<path d="M12 92 H24 L23 108 H13Z" fill="#14142a" stroke="${GOLD}" stroke-width="1"/>` +
      `<path d="M12 92 L18 88 L24 92" fill="none" stroke="${GOLD}" stroke-width=".8"/>` +
      `<circle cx="18" cy="100" r="3.4" fill="#f5d0fe" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/>` +
      `<circle cx="18" cy="100" r="11" fill="#f5d0fe" opacity=".12"/></g>`,
  },

  // ---------------- Light moods (the atmosphere around your class colour) ----------------
  {
    id: 'ashen-moon', name: 'Ashen Moon', slot: 'mood', rarity: 'rare', stat: 'spirit', unlock: { kind: 'reflections', n: 10 }, boons: {}, moodLayer: 'back',
    blurb: 'Ten Campfire nights. Cold moonlight in a stone archway.',
    art: () => `<rect width="120" height="180" fill="#94a3b8" opacity=".08"/><circle cx="22" cy="22" r="9" fill="#f8fafc" opacity=".55" filter="url(#BLUR2)"/><circle cx="25" cy="20" r="7" fill="#07070f" opacity=".55"/><g fill="#f8fafc" opacity=".12"><path d="M60 50 L30 0 H38Z"/><path d="M60 50 L82 0 H90Z"/></g>`,
  },
  {
    id: 'cinder-hearth', name: 'Cinder Hearth', slot: 'mood', rarity: 'epic', stat: 'spirit', unlock: { kind: 'fire', n: 3 }, boons: {}, moodLayer: 'back',
    blurb: 'Your fire became a brazier. Now you stand before a forge.',
    art: () => `<ellipse cx="60" cy="176" rx="70" ry="40" fill="#f97316" opacity=".16" filter="url(#BLUR2)"/>${sparks([[30, 120], [92, 104], [40, 80], [86, 70]])}`,
  },
  {
    id: 'glacial-dusk', name: 'Glacial Dusk', slot: 'mood', rarity: 'rare', stat: 'mind', unlock: { kind: 'perfectWeeks', n: 2 }, boons: {}, moodLayer: 'back',
    blurb: 'Two perfect weeks. A calm, cold dusk behind you.',
    art: () => `<rect y="110" width="120" height="70" fill="#14b8a6" opacity=".12" filter="url(#BLUR2)"/><path d="M0 150 Q30 140 60 148 Q90 156 120 146" stroke="#99f6e4" stroke-opacity=".3" stroke-width=".6" fill="none"/>`,
  },
  {
    id: 'eclipse-crimson', name: 'Eclipse Crimson', slot: 'mood', rarity: 'legendary', stat: 'body', unlock: { kind: 'duels', n: 3 }, boons: {}, moodLayer: 'back',
    blurb: 'Three Ghost Duels won. A crimson eclipse crowns you.',
    art: () => `<circle cx="60" cy="34" r="26" fill="none" stroke="#e11d48" stroke-width="2.2" opacity=".55" filter="url(#BLUR2)"/><circle cx="60" cy="34" r="24" fill="#07070f" opacity=".35"/><rect width="120" height="180" fill="#e11d48" opacity=".05"/>`,
  },
  {
    id: 'voidwalker', name: 'Voidwalker', slot: 'mood', rarity: 'mythic', stat: 'spirit', unlock: { kind: 'collection', n: 0 }, boons: {}, moodLayer: 'front',
    blurb: 'Every piece in the Armory earned. Only the head, the eyes and the blade remain in the light.',
    art: () => `<defs><linearGradient id="vw" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#07070f" stop-opacity="0"/><stop offset=".95" stop-color="#07070f" stop-opacity=".92"/></linearGradient></defs><rect width="120" height="180" fill="url(#vw)"/>`,
  },
  {
    id: 'dawn-vigil-gold', name: 'Dawn Vigil Gold', slot: 'mood', rarity: 'mythic', stat: 'spirit', unlock: { kind: 'legend' }, boons: {}, moodLayer: 'back',
    recolor: { color: GOLD, light: PALE },
    blurb: 'For finishing a legend: the one true recolour. Antique gold, earned.',
    art: () => `<g fill="${PALE}" opacity=".1"><path d="M60 50 L50 0 H54Z"/><path d="M60 50 L66 0 H70Z"/></g>`,
  },
];

// ---------------- Relics: a finished legend's mark, carried by any hero ----------------
const GLYPH: Record<UserClass, string> = {
  warrior: 'M-3.5 -4 H3.5 V0 Q3.5 3 0 4.5 Q-3.5 3 -3.5 0Z',
  scholar: 'M-4 -2.5 Q-2 -3.5 0 -2.5 Q2 -3.5 4 -2.5 V3 Q2 2 0 3 Q-2 2 -4 3Z M0 -2.5 V3',
  monk: 'M0 -4.5 Q3.5 -0.5 0 4 Q-3.5 -0.5 0 -4.5Z',
  guildmaster: 'M0 -4.2 A4.2 4.2 0 1 1 -0.01 -4.2Z M0 -2.4 V2.4 M-1.4 -1.2 H1.4',
  bard: 'M1.5 -4.5 V2 A1.8 1.4 0 1 1 0 0.8 V-3.5Z',
};

export const RELICS: ArmoryItem[] = LEGENDS.map((l) => {
  const cls = (Object.keys(CLASS_LOOKS) as UserClass[]).find((c) => CLASS_LOOKS[c].some((x) => x.id === l.lookId))!;
  const look = CLASS_LOOKS[cls].find((x) => x.id === l.lookId)!;
  const piece = l.tracks[0].names[3];
  return {
    id: `relic-${l.lookId}`,
    name: `Relic: ${piece}`,
    slot: 'relic' as Slot,
    rarity: 'mythic' as Rarity,
    stat: l.tracks[0].metric.kind === 'rank' || l.tracks[0].metric.kind === 'quests' ? l.tracks[0].metric.stat : ('spirit' as StatType),
    unlock: { kind: 'relic', lookId: l.lookId },
    boons: { might: 3, fortune: 3, ward: 3, resolve: 3 },
    blurb: `${l.title}, finished as the ${look.name}. Any of your heroes may carry its mark.`,
    art: (t: number) =>
      `<g class="hq-bob"><circle cx="16" cy="44" r="7" fill="#07070f" stroke="${GOLD}" stroke-width="1"/>` +
      `<g transform="translate(16 44)"><path d="${GLYPH[cls]}" fill="${look.light}" stroke="${look.color}" stroke-width=".4" filter="url(#${t >= 3 ? 'BLUR2' : 'GLOW'})"/></g>` +
      `<circle cx="16" cy="44" r="10" fill="${look.color}" opacity=".12"/></g>`,
  };
});

/** Matching pieces: wear all three for the title and a flourish. */
export const SETS: { id: string; name: string; title: string; area: string; items: string[]; color: string }[] = [
  { id: 'iron', name: 'Iron Set', title: 'Ironclad', area: 'Body', items: ['iron-broadsword', 'sellsword', 'wolfpelt'], color: '#94a3b8' },
  { id: 'campfire', name: 'Campfire Set', title: 'Keeper of the Flame', area: 'Spirit', items: ['chain-censer', 'ravencloak', 'soulbound-lantern'], color: '#f97316' },
  { id: 'dawn', name: 'Dawn Set', title: 'Dawnsworn', area: 'Glory', items: ['sunforged-claymore', 'sovereign-aegis', 'war-banner'], color: GOLD },
];

export const ALL_ARMORY: ArmoryItem[] = [...ARMORY, ...RELICS];

export const RARITY: Record<Rarity, { label: string; color: string }> = {
  common: { label: 'Common', color: '#94a3b8' },
  rare: { label: 'Rare', color: '#60a5fa' },
  epic: { label: 'Epic', color: '#c084fc' },
  legendary: { label: 'Legendary', color: GOLD },
  mythic: { label: 'Mythic', color: '#fb923c' },
};

export const SLOTS: { id: Slot; label: string; hint: string }[] = [
  { id: 'weapon', label: 'Back weapon', hint: 'Slung across the back — your own weapon stays in hand.' },
  { id: 'finish', label: 'Armour finish', hint: 'Detail on your own armour; your shape never changes.' },
  { id: 'cloak', label: 'Cloak', hint: 'Behind you: mantles, rings, banners, wings.' },
  { id: 'charm', label: 'Charm', hint: 'In front: sashes and lanterns.' },
  { id: 'relic', label: 'Relic', hint: 'The mark of a legend you finished, carried by any hero.' },
  { id: 'mood', label: 'Light', hint: 'The atmosphere around your class colour. The colour itself stays yours.' },
];

export const itemById = (id: string | undefined) => ALL_ARMORY.find((i) => i.id === id) ?? null;
