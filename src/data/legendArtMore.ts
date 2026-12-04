/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LegendTiers } from '../utils/legends';
import { resolveLook } from './classHeroes';

// ---------------------------------------------------------
// LEGEND ART, PART II — the other seven looks, drawn at any mix of chapters.
// Same contract as data/legendArt: tiers follow the order of that legend's
// tracks; markup uses LIGHT/COLOR/#GLOW/#BLUR2/#SIL/#RIM placeholders and is
// authored here, never user input.
// ---------------------------------------------------------

type Pt = [number, number];
const GOLD = '#d4af37';
const glow = (on: boolean) => (on ? ' filter="url(#GLOW)"' : '');
const blur = (on: boolean) => (on ? ' filter="url(#BLUR2)"' : '');
const f1 = (n: number) => n.toFixed(1);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mirror = (half: Pt[]) => {
  const pts = [...half, ...[...half].reverse().map(([x, y]) => [120 - x, y] as Pt)];
  return 'M' + pts.map(([x, y]) => `${x},${y}`).join(' L') + ' Z';
};
const path = (d: string) => `<path d="${d}" fill="url(#SIL)" stroke="url(#RIM)" stroke-width="1.3" stroke-linejoin="round"/>`;
const lookOutline = (cls: 'warrior' | 'monk' | 'guildmaster' | 'bard', id: string) => path(resolveLook(cls, id).outline);

// ---------------- Ronin · helm / armour / blade ----------------
const RONIN_BODY: Pt[] = [[60, 27], [64, 27.5], [67.5, 31], [68.5, 37], [67, 43], [64.5, 47], [64, 50], [72, 52], [80, 55], [83, 62], [84, 90], [80, 100], [84, 124], [94, 166], [60, 170]];
const RONIN_COAT: Pt[] = [[64, 50], [84, 53], [94, 60], [98, 100], [104, 150], [100, 168], [60, 170]];

function ronin([helm, armour, blade]: LegendTiers): string {
  const s: string[] = [];
  if (armour === 3) {
    s.push(`<path d="${mirror(RONIN_COAT)}" fill="#07070e" stroke="${GOLD}" stroke-opacity=".55" stroke-width=".8"/>`
      + '<path d="M27 64 L27 4" stroke="#2a1d12" stroke-width="1.6"/><path d="M27 6 L11 6 L11 40 L27 40Z" fill="url(#SIL)" stroke="COLOR" stroke-opacity=".7" stroke-width=".8"/>'
      + `<circle cx="19" cy="20" r="4" fill="none" stroke="${GOLD}" stroke-width=".8"/><circle cx="19" cy="20" r="1.4" fill="LIGHT" filter="url(#GLOW)"/>`);
  }
  s.push(path(mirror(RONIN_BODY)));
  // armour
  if (armour === 0) s.push('<path d="M70 52 L60 72 L50 52" fill="none" stroke="COLOR" stroke-opacity=".55" stroke-width=".9"/>');
  if (armour >= 1) {
    s.push(`<path d="M47 59 L73 59 L75 93 L45 93Z" fill="url(#SIL)" stroke="${armour === 3 ? GOLD : 'COLOR'}" stroke-opacity=".8" stroke-width=".9"/>`);
    for (const y of [67, 75, 83]) s.push(`<path d="M46.5 ${y} H73.5" stroke="COLOR" stroke-opacity=".4" stroke-width=".55"/>`);
  }
  if (armour === 1) for (const d of ['M70 51 L82 53 L84 59 L72 58Z', 'M50 51 L38 53 L36 59 L48 58Z']) s.push(`<path d="${d}" fill="url(#SIL)" stroke="COLOR" stroke-opacity=".7" stroke-width=".7"/>`);
  if (armour >= 2) {
    const trim = armour === 3 ? GOLD : 'LIGHT';
    for (const d of ['M71 53 L91 55 L90 75 L75 75Z', 'M49 53 L29 55 L30 75 L45 75Z']) s.push(`<path d="${d}" fill="url(#SIL)" stroke="${trim}" stroke-width=".95"/>`);
    for (const y of [60, 65, 70]) s.push(`<path d="M73 ${y} L90.5 ${y + 0.6} M47 ${y} L29.5 ${y + 0.6}" stroke="COLOR" stroke-opacity=".5" stroke-width=".5"/>`);
    s.push('<path d="M53 62 L57 66 L53 70 M67 62 L63 66 L67 70" fill="none" stroke="COLOR" stroke-opacity=".6" stroke-width=".55"/>');
    for (const x0 of [46, 55, 64]) s.push(`<path d="M${x0} 101 L${x0 + 9} 101 L${x0 + 10} 117 L${x0 - 1} 117Z" fill="url(#SIL)" stroke="COLOR" stroke-opacity=".55" stroke-width=".6"/>`);
  }
  if (armour === 3) s.push('<path d="M60 62 L62 66 L60 70 L58 66Z" fill="LIGHT" filter="url(#GLOW)"/>');
  s.push(`<path d="M45 98 H75 V102 H45Z" fill="#14142a" stroke="${armour >= 2 ? GOLD : 'COLOR'}" stroke-opacity=".8" stroke-width=".6"/>`);
  // face, eyes, helm
  s.push('<path d="M60 30 Q66 31 66 39 Q65 46 60 48 Q55 46 54 39 Q54 31 60 30Z" fill="#05050c"/>');
  const ey = helm ? 37.5 : 39;
  s.push(`<path d="M54.5 ${ey} l4 1.2 M65.5 ${ey} l-4 1.2" stroke="LIGHT" stroke-width="1.6" stroke-linecap="round" filter="url(#GLOW)"/>`);
  s.push([
    '<path d="M31 36 L60 16 L89 36 L87 38 Q60 33 33 38Z" fill="#241d12" stroke="#a8875a" stroke-opacity=".7" stroke-width=".8"/><g stroke="#a8875a" stroke-opacity=".35" stroke-width=".5"><path d="M60 16 L44 35"/><path d="M60 16 L52 34"/><path d="M60 16 L68 34"/><path d="M60 16 L76 35"/></g>',
    '<path d="M39 33 L60 19 L81 33 L79 35 Q60 31 41 35Z" fill="url(#SIL)" stroke="LIGHT" stroke-opacity=".6" stroke-width=".9"/><circle cx="60" cy="26" r="2" fill="none" stroke="COLOR" stroke-width=".7"/>',
    '<path d="M60 21 L66 21 L72 26 L82 32 L78 37 L70 35 Q60 31 50 35 L42 37 L38 32 L48 26 L54 21Z" fill="url(#SIL)" stroke="LIGHT" stroke-width="1"/><path d="M60 22 Q46 12 42 2 Q54 10 60 16 Q66 10 78 2 Q74 12 60 22Z" fill="LIGHT" filter="url(#GLOW)"/><path d="M48 30 H72" stroke="COLOR" stroke-opacity=".6" stroke-width=".6"/><path d="M54 39 H66 V46 Q60 50 54 46Z" fill="#05050c" stroke="COLOR" stroke-opacity=".5" stroke-width=".5"/>',
    `<path d="M57 19 Q45 10 40 -2 Q49 7 59 15Z M63 19 Q75 10 80 -2 Q71 7 61 15Z" fill="${GOLD}" filter="url(#GLOW)"/><path d="M60 18 L67 18 L74 24 L87 31 L83 37 L71 35 Q60 30 49 35 L37 37 L33 31 L46 24 L53 18Z" fill="url(#SIL)" stroke="${GOLD}" stroke-width="1.1"/><path d="M47 29 H73 M44 33 H76" stroke="LIGHT" stroke-opacity=".5" stroke-width=".55"/><circle cx="60" cy="19" r="2.4" fill="LIGHT" filter="url(#GLOW)"/><path d="M53 39 H67 V46 Q60 51 53 46Z" fill="#05050c" stroke="${GOLD}" stroke-opacity=".7" stroke-width=".6"/>`,
  ][helm]);
  // katana
  const tip: Pt = blade < 3 ? [106, 18] : [110, 11];
  const bl = `M60 96 L${tip[0]} ${tip[1]} L${tip[0] + 2} ${tip[1] + 2} L64 99Z`;
  if (blade === 0) s.push(`<path d="${bl}" fill="#8b95a5" stroke="#cbd5e1" stroke-width=".3"/>`);
  else if (blade === 1) s.push(`<path d="${bl}" fill="#aab4c3"/><path d="M61.5 96.5 L${tip[0] + 0.5} ${tip[1] + 0.5}" stroke="#ffffff" stroke-width=".55" opacity=".9"/>`);
  else if (blade === 2) s.push(`<path d="${bl}" fill="LIGHT" filter="url(#GLOW)"/><g fill="#05050c" font-size="3.2" font-family="serif"><text x="74" y="77" transform="rotate(-60 74 77)">ᚠ</text><text x="84" y="60" transform="rotate(-60 84 60)">ᚢ</text></g>`);
  else {
    const runes = [...'ᚠᚢᚦᚨᚱ'].map((g, i) => { const x = f1(68 + i * 8.5), y = f1(83 - i * 14.5); return `<text x="${x}" y="${y}" transform="rotate(-60 ${x} ${y})">${g}</text>`; }).join('');
    const sparks = range(5).map((i) => `<circle cx="${70 + i * 9}" cy="${78 - i * 15}" r=".7" fill="#f3e5ab" class="hq-twinkle" style="animation-delay:${(i * 0.35).toFixed(2)}s"/>`).join('');
    s.push(`<path d="${bl}" fill="LIGHT" filter="url(#BLUR2)"/><g fill="#05050c" font-size="3.4" font-family="serif">${runes}</g>${sparks}`);
  }
  s.push(`<ellipse cx="62" cy="97" rx="5" ry="2" fill="${blade >= 2 ? GOLD : '#64748b'}" transform="rotate(-60 62 97)"/>`
    + '<path d="M60 99 L52 113" stroke="#3b2a1a" stroke-width="3.4" stroke-linecap="round"/>'
    + '<path d="M54 104 Q60 100 64 106 L60 112 Q56 110 52 112Z" fill="#14142a" stroke="COLOR" stroke-opacity=".6" stroke-width=".7"/>');
  return s.join('');
}

// ---------------- Dragon Slayer · blade / trophies / cloak ----------------
function dragonSlayer([blade, trophies, cloak]: LegendTiers): string {
  const s: string[] = [];
  if (cloak === 3) {
    for (const sgn of [1, -1]) {
      const pts: Pt[] = [[84, 52], [108, 30], [116, 58], [112, 92], [104, 82], [100, 112], [92, 98], [86, 120]];
      const d = 'M' + pts.map(([x, y]) => `${60 + sgn * (x - 60)} ${y}`).join(' L') + 'Z';
      const bones = ([[116, 58], [104, 82], [92, 98]] as Pt[]).map(([x, y]) => `<path d="M${60 + sgn * 24} 52 L${60 + sgn * (x - 60)} ${y}" stroke="LIGHT" stroke-opacity=".35" stroke-width=".6"/>`).join('');
      s.push(`<path d="${d}" fill="#0a1310" stroke="LIGHT" stroke-opacity=".55" stroke-width=".8" stroke-linejoin="round"/>${bones}`);
    }
  }
  s.push(lookOutline('warrior', 'dragon-slayer'));
  if (cloak === 1) s.push('<path d="M84 150 l-2 10 M90 140 l-3 12 M36 150 l2 10 M30 140 l3 12" stroke="COLOR" stroke-opacity=".45" stroke-width=".6"/>');
  if (cloak >= 2) {
    const xs = [82, 88, 94, 22, 28, 34];
    const scales = range(7).flatMap((r) => xs.map((x) => `<path d="M${x} ${100 + r * 8} q3 4 6 0" fill="none"/>`)).join('');
    s.push(`<g stroke="LIGHT" stroke-opacity="${cloak === 2 ? 0.35 : 0.5}" stroke-width=".55">${scales}</g>`);
  }
  s.push('<path d="M53 36 l5 2 M67 36 l-5 2" stroke="LIGHT" stroke-width="2" stroke-linecap="round" filter="url(#GLOW)"/><path d="M60 24 V46" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/><path d="M70 51 Q60 58 50 51" fill="none" stroke="COLOR" stroke-opacity=".5" stroke-width=".8"/>');
  s.push('<path d="M80 49 L84 40 L86 50 L90 43 L91 54 L96 50 L92 60Z" fill="url(#SIL)" stroke="LIGHT" stroke-opacity=".8" stroke-width=".7"/>');
  if (trophies < 3) s.push('<path d="M40 49 L36 40 L34 50 L30 43 L29 54 L24 50 L28 60Z" fill="url(#SIL)" stroke="LIGHT" stroke-opacity=".8" stroke-width=".7"/>');
  else {
    s.push('<path d="M18 30 Q14 22 18 14 Q20 24 26 30Z" fill="#cbd5e1" stroke="#64748b" stroke-width=".5"/>'
      + '<path d="M44 52 Q42 38 30 36 Q20 36 16 44 L12 50 Q12 56 18 57 L20 62 L23 58 L26 63 L29 58 L33 62 L35 57 Q41 57 44 52Z" fill="#d6d3c4" stroke="#94a3b8" stroke-width=".6"/>'
      + '<path d="M36 40 Q32 44 34 48" fill="none" stroke="#94a3b8" stroke-width=".5"/><ellipse cx="27" cy="45" rx="3.4" ry="2.4" fill="#05050c"/><circle cx="27" cy="45" r="1.1" fill="LIGHT" filter="url(#BLUR2)"/><circle cx="16" cy="51" r=".8" fill="#05050c"/>');
  }
  if (trophies >= 1) {
    s.push('<path d="M50 54 Q60 62 70 54" fill="none" stroke="#5c3a1a" stroke-width=".7"/>'
      + ([[54, 57], [59.5, 59], [65, 57]] as Pt[]).map(([x, y]) => `<path d="M${x} ${y} q-1 4 1 7 q1 -3 1 -7Z" fill="#e5e7eb"/>`).join(''));
  }
  if (trophies >= 2) s.push('<path d="M57 22 Q46 16 42 4 Q50 12 58 17Z M63 22 Q74 16 78 4 Q70 12 62 17Z" fill="#cbd5e1" stroke="#64748b" stroke-width=".5"/>');
  if (blade === 0) s.push('<path d="M71 92 L106 10 L110 12 L77 95Z" fill="#8b95a5" stroke="#cbd5e1" stroke-width=".3"/>');
  else if (blade === 1) s.push('<path d="M70 92 L106 9 L111 12 L78 96Z" fill="#aab4c3"/><path d="M73 92 L107 13" stroke="#fff" stroke-width=".6" opacity=".8"/><path d="M95 34 l2 1 M99 26 l2 1" stroke="#475569" stroke-width="1"/>');
  else {
    s.push(`<path d="M71 92 L106 10 L110 12 L77 95Z" fill="LIGHT"${blade === 3 ? blur(true) : glow(true)}/>`
      + '<g stroke="COLOR" stroke-width=".5" opacity=".8">' + range(8).map((i) => `<path d="M${f1(74 + i * 4.2)} ${f1(86 - i * 9.6)} q1.6 -1 3 0.6"/>`).join('') + '</g>');
    if (blade === 3) {
      s.push('<g fill="#fbbf24" class="hq-twinkle">' + range(5).map((i) => `<circle cx="${78 + i * 6}" cy="${80 - i * 12}" r=".8" style="animation-delay:${(i * 0.3).toFixed(1)}s"/>`).join('') + '</g>'
        + '<path d="M106 10 q4 -6 1 -10 q6 4 5 12" fill="#f59e0b" opacity=".8" class="hq-flicker"/>');
    }
  }
  const hilt = blade >= 2 ? GOLD : '#64748b';
  s.push(`<path d="M64 88 L84 98" stroke="${hilt}" stroke-width="3.2" stroke-linecap="round"/><path d="M72 95 L66 108" stroke="#3b2a1a" stroke-width="3"/>`
    + `<circle cx="65" cy="110" r="2.4" fill="${hilt}"${glow(blade >= 2)}/><path d="M62 96 Q68 90 76 96 L74 104 Q68 100 63 104Z" fill="#14142a" stroke="COLOR" stroke-opacity=".6" stroke-width=".7"/>`);
  return s.join('');
}

// ---------------- Sun Paladin · hammer / sunburst / sigil ----------------
function sunPaladin([hammer, sun, sigil]: LegendTiers): string {
  const s: string[] = [];
  if (sun === 1) s.push(`<circle cx="60" cy="32" r="10" fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".6"/><circle cx="60" cy="22" r="1.4" fill="#f3e5ab" filter="url(#GLOW)"/>`);
  if (sun === 2) {
    const rays = ([[60, 0], [82, 6], [38, 6], [96, 22], [24, 22], [100, 40], [20, 40]] as Pt[]).map(([x, y]) => `<path d="M60 32 L${x} ${y}"/>`).join('');
    s.push(`<g stroke="${GOLD}" stroke-width="1.3" opacity=".55">${rays}</g><circle cx="60" cy="32" r="18" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity=".7"/>`);
  }
  if (sun === 3) {
    s.push('<circle cx="60" cy="34" r="30" fill="#f3e5ab" opacity=".22" filter="url(#BLUR2)"/><circle cx="60" cy="34" r="22" fill="none" stroke="#f3e5ab" stroke-width="1.4" opacity=".85" filter="url(#GLOW)"/>');
    const rays = range(16).map((i) => { const a = (i * Math.PI) / 8; return `<line x1="${f1(60 + 25 * Math.cos(a))}" y1="${f1(34 + 25 * Math.sin(a))}" x2="${f1(60 + 58 * Math.cos(a))}" y2="${f1(34 + 58 * Math.sin(a))}"/>`; }).join('');
    s.push(`<g stroke="${GOLD}" stroke-width="1" opacity=".55" class="hq-spin-slow" style="transform-origin:60px 34px">${rays}</g>`);
  }
  s.push(lookOutline('warrior', 'sun-paladin'));
  s.push(`<rect x="53" y="36.5" width="14" height="2.2" rx="1" fill="LIGHT" filter="url(#GLOW)"/><path d="M60 19 V35" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/><path d="M70 51 Q60 58 50 51" fill="none" stroke="${sigil >= 2 ? GOLD : 'COLOR'}" stroke-width="1"/>`);
  const tab = ['#94a3b8', '#cbd5e1', '#e5e7eb', '#f8fafc'][sigil];
  s.push(`<path d="M52 56 H68 L66 140 L60 148 L54 140Z" fill="${tab}" opacity=".9"${sigil === 3 ? ` stroke="${GOLD}" stroke-width=".9"` : ''}/>`);
  if (sigil === 1) s.push(`<circle cx="60" cy="80" r="6" fill="none" stroke="${GOLD}" stroke-width="1"/>`);
  else if (sigil >= 2) {
    s.push(`<circle cx="60" cy="80" r="7" fill="${GOLD}"${sigil === 3 ? blur(true) : glow(true)}/>`
      + `<g stroke="${GOLD}" stroke-width="1.2" filter="url(#GLOW)"><path d="M60 68 V64 M60 92 V96 M48 80 H44 M72 80 H76 M51.5 71.5 l-3 -3 M68.5 71.5 l3 -3 M51.5 88.5 l-3 3 M68.5 88.5 l3 3"/></g>`);
  }
  s.push('<path d="M54 110 H66" stroke="COLOR" stroke-width="1.4"/>');
  s.push(`<path d="M96 60 V150" stroke="#5c3a1a" stroke-width="${hammer < 3 ? 2.4 : 2.8}"/>`);
  if (hammer === 0) s.push('<rect x="90" y="50" width="12" height="10" rx="1.5" fill="#7c5a3a" stroke="#5c3a1a" stroke-width=".6"/>');
  else if (hammer === 1) s.push('<rect x="88" y="48" width="16" height="12" rx="1.5" fill="#475569" stroke="#94a3b8" stroke-width=".8"/>');
  else if (hammer === 2) s.push('<rect x="88" y="48" width="16" height="12" rx="1.5" fill="url(#SIL)" stroke="LIGHT" stroke-width="1"/><rect x="90" y="51" width="12" height="6" rx="1" fill="LIGHT" filter="url(#GLOW)"/>');
  else {
    s.push(`<rect x="85" y="44" width="22" height="16" rx="2" fill="url(#SIL)" stroke="${GOLD}" stroke-width="1.2"/><rect x="88" y="48" width="16" height="8" rx="1" fill="#f3e5ab" filter="url(#BLUR2)"/>`
      + '<g stroke="#f3e5ab" stroke-width=".6" opacity=".7">' + range(8).map((i) => { const a = (i * Math.PI) / 4; return `<line x1="96" y1="52" x2="${f1(96 + 16 * Math.cos(a))}" y2="${f1(52 + 16 * Math.sin(a))}"/>`; }).join('') + '</g>');
  }
  return s.join('');
}

// ---------------- Archmage · staff / tomes / robes ----------------
const SCHOLAR: Pt[] = [[60, 18], [64, 20], [70, 27], [74, 38], [74, 48], [73, 53], [80, 56], [88, 62], [91, 72], [93, 88], [97, 104], [86, 106], [80, 100], [76, 108], [81, 138], [90, 170], [60, 171]];
const HATS: Pt[][] = [[], [[60, 13], [63, 17], [67, 25], [71, 31], [82, 34], [72, 37], [74, 46]], [[60, 2], [62, 8], [66, 20], [70, 30], [86, 34], [73, 38], [74, 46]], [[60, 2], [62, 8], [66, 20], [70, 30], [86, 34], [73, 38], [74, 46]]];

function archmage([staff, tomes, robes]: LegendTiers): string {
  const s: string[] = [];
  const top = [48, 44, 40, 40][staff];
  s.push(`<path d="M96 ${top} L96 170" stroke="#5c3a1a" stroke-width="${(2 + staff * 0.2).toFixed(1)}"/>`);
  if (staff === 0) s.push(`<circle cx="96" cy="${top}" r="2.4" fill="#3b2a1a"/>`);
  else if (staff === 1) s.push(`<path d="M96 ${top - 9} L99 ${top - 3} L96 ${top + 1} L93 ${top - 3}Z" fill="LIGHT" opacity=".85" filter="url(#GLOW)"/>`);
  else {
    s.push(`<path d="M96 ${top} Q90 ${top - 6} 93 ${top - 14} M96 ${top} Q102 ${top - 6} 99 ${top - 14}" stroke="#5c3a1a" stroke-width="1.6" fill="none"/><circle cx="96" cy="${top - 9}" r="${staff === 2 ? 4.5 : 5}" fill="LIGHT" filter="url(#BLUR2)"/>`);
    if (staff === 3) {
      const rays = range(8).map((i) => { const a = (i * Math.PI) / 4; return `<line x1="96" y1="${top - 9}" x2="${f1(96 + 16 * Math.cos(a))}" y2="${f1(top - 9 + 16 * Math.sin(a))}"/>`; }).join('');
      s.push(`<g stroke="LIGHT" stroke-width=".6" opacity=".6">${rays}</g><circle cx="96" cy="${top - 9}" r="11" fill="none" stroke="#f3e5ab" stroke-width=".6" stroke-dasharray="1.5 2"/>`);
    }
  }
  s.push(path(mirror(robes === 0 ? SCHOLAR : [...HATS[robes], ...SCHOLAR.slice(5)])));
  const eye = robes === 3 ? '#fff' : 'LIGHT';
  if (robes === 0) {
    s.push(`<path d="M60 30 Q68 32 69 44 Q66 54 60 55 Q54 54 51 44 Q52 32 60 30Z" fill="#05050c"/><circle cx="56" cy="44" r="1.3" fill="${eye}" filter="url(#GLOW)"/><circle cx="64" cy="44" r="1.3" fill="${eye}" filter="url(#GLOW)"/>`);
  } else {
    s.push(`<path d="M52 40 H68 L66 50 Q60 54 54 50Z" fill="#05050c"/><circle cx="56.5" cy="44" r="1.3" fill="${eye}" filter="url(#GLOW)"/><circle cx="63.5" cy="44" r="1.3" fill="${eye}" filter="url(#GLOW)"/>`);
  }
  if (staff >= 1) {
    const by = [0, 62, 80, 92][staff];
    s.push(`<path d="M53 50 Q60 54 67 50 L${63 + staff} ${by - 8} L60 ${by} L${57 - staff} ${by - 8}Z" fill="#cbd5e1"${staff === 3 ? ' stroke="#f3e5ab" stroke-width=".4"' : ''}/>`);
  }
  if (robes >= 2) s.push(`<path d="M54 30 Q60 27 66 30" stroke="${GOLD}" stroke-width="1.5" fill="none"/>`);
  if (robes === 3) s.push('<path d="M60 0 l1 2.5 l2.6 .3 l-2 1.6 l.7 2.6 l-2.3 -1.4 l-2.3 1.4 l.7 -2.6 l-2 -1.6 l2.6 -.3Z" fill="#f3e5ab" filter="url(#GLOW)"/>');
  s.push(`<path d="M60 ${[56, 66, 82, 94][staff]} V170" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/>`);
  if (robes >= 2) {
    if (robes === 3) s.push('<path d="M48 112 L54 126 L66 118 L72 136 M50 148 L64 152 L76 160" stroke="LIGHT" stroke-opacity=".45" stroke-width=".45" fill="none"/>');
    s.push(([[48, 112], [54, 126], [66, 118], [72, 136], [50, 148], [64, 152], [76, 160], [44, 162]] as Pt[]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#f3e5ab" opacity=".85"/>`).join(''));
  }
  if (robes === 3) s.push(`<path d="M30 168 L90 168" stroke="${GOLD}" stroke-width=".8" opacity=".7"/>`);
  const tome = (x: number, y: number, sc: number, cls: string) => `<g class="${cls}"><g transform="translate(${x} ${y}) scale(${sc})">`
    + `<path d="M-10 0 Q-5 -3 0 0 Q5 -3 10 0 L10 7 Q5 4 0 7 Q-5 4 -10 7Z" fill="#e5e7eb" stroke="${GOLD}" stroke-width=".7"/>`
    + '<path d="M0 0 V7" stroke="#94a3b8" stroke-width=".5"/><path d="M-7 2 h5 M-7 4 h4 M2 2 h5 M2 4 h4" stroke="COLOR" stroke-width=".5"/><ellipse cx="0" cy="3" rx="13" ry="7" fill="LIGHT" opacity=".18"/></g></g>';
  if (tomes === 0) s.push('<rect x="64" y="104" width="6" height="8" rx=".8" fill="#5c3a1a" stroke="#8b5a2b" stroke-width=".5"/>');
  else if (tomes === 1) s.push(`<path d="M62 104 Q65 108 66 110" stroke="${GOLD}" stroke-width=".5" stroke-dasharray="1 .8" fill="none"/><rect x="63" y="109" width="8" height="10" rx="1" fill="#2a3a66" stroke="${GOLD}" stroke-width=".6"/>`);
  else if (tomes === 2) s.push(tome(24, 74, 1, 'hq-bob'));
  else s.push(tome(23, 72, 0.95, 'hq-bob') + tome(30, 120, 0.8, 'hq-bob2') + tome(38, 22, 0.75, 'hq-bob'));
  return s.join('');
}

// ---------------- Staff Ascetic · staff / flames / sash ----------------
function staffAscetic([staff, flames, sash]: LegendTiers): string {
  const s: string[] = [];
  const wood = ['#7c5a3a', '#5c3a1a', '#5c3a1a', '#3b2a1a'][staff];
  s.push(`<g transform="rotate(-12 60 56)"><rect x="10" y="54" width="100" height="3.2" rx="1.6" fill="${wood}"${glow(staff === 3)}/>`);
  if (staff === 0) s.push([18, 30, 88, 100].map((x) => `<rect x="${x}" y="53.6" width="3" height="4" fill="#cbd5e1" opacity=".8"/>`).join(''));
  if (staff >= 1) s.push([20, 26, 92, 98].map((x) => `<rect x="${x}" y="53.4" width="2" height="4.4" fill="#94a3b8"/>`).join(''));
  if (staff >= 2) {
    const cap = staff === 2 ? '#34d399' : GOLD;
    s.push(`<rect x="10" y="53" width="7" height="5.2" rx="1" fill="${cap}" filter="url(#GLOW)"/><rect x="103" y="53" width="7" height="5.2" rx="1" fill="${cap}" filter="url(#GLOW)"/>`);
  }
  s.push('</g>');
  s.push(lookOutline('monk', 'staff-ascetic'));
  s.push('<path d="M54 33 q2 1.4 4 0 M62 33 q2 1.4 4 0" stroke="LIGHT" stroke-width=".9" fill="none"/><circle cx="60" cy="27" r="1.6" fill="LIGHT" filter="url(#GLOW)"/>'
    + '<g fill="#7c5a3a"><circle cx="54" cy="48" r="1.2"/><circle cx="57" cy="50" r="1.2"/><circle cx="60" cy="51" r="1.4"/><circle cx="63" cy="50" r="1.2"/><circle cx="66" cy="48" r="1.2"/></g>'
    + '<path d="M84 52 Q72 66 62 74 M36 52 Q48 66 58 74" fill="none" stroke="COLOR" stroke-opacity=".55" stroke-width=".9"/>'
    + '<path d="M60 62 L64 78 L60 82 L56 78Z" fill="LIGHT" filter="url(#GLOW)"/><ellipse cx="60" cy="72" rx="12" ry="14" fill="COLOR" opacity=".3" filter="url(#GLOW)"/>'
    + '<path d="M60 112 V148" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/>');
  const belt = ['#e5e7eb', '#8b5a2b', '#0b0b14', GOLD][sash];
  s.push(`<path d="M80 106 Q60 110 40 106 L40 111 Q60 115 80 111Z" fill="${belt}" stroke="${sash === 2 ? '#94a3b8' : 'none'}" stroke-width=".5"${glow(sash === 3)}/>`
    + `<path d="M62 111 L66 126 L63 127 L60 113 M58 111 L54 126 L57 127 L60 113" fill="${belt}"${sash === 2 ? ' stroke="#94a3b8" stroke-width=".4"' : ''}/>`);
  const spots: [number, number, number][] = ([[30, 120, 1], [92, 112, 1], [24, 150, 0.8], [98, 146, 0.8], [20, 92, 0.9], [100, 84, 0.9]] as [number, number, number][]).slice(0, [0, 2, 4, 6][flames]);
  if (spots.length) {
    s.push('<g fill="LIGHT" filter="url(#GLOW)" class="hq-float">' + spots.map(([x, y, sc]) => `<path d="M${x} ${y} q${f1(-3 * sc)} ${f1(-8 * sc)} 0 ${f1(-14 * sc)} q${f1(3 * sc)} ${f1(6 * sc)} 0 ${f1(14 * sc)}Z"/>`).join('') + '</g>');
  }
  if (flames === 3) s.push('<ellipse cx="60" cy="120" rx="44" ry="10" fill="none" stroke="LIGHT" stroke-opacity=".35" stroke-width=".6" stroke-dasharray="1.5 2.5"/>');
  return s.join('');
}

// ---------------- Merchant King · crown / mantle / key & vault ----------------
function merchantKing([crown, mantle, vault]: LegendTiers): string {
  const s: string[] = [];
  if (vault === 3) {
    s.push(`<circle cx="60" cy="78" r="44" fill="#120d05" stroke="${GOLD}" stroke-width="1.4"/><circle cx="60" cy="78" r="38" fill="none" stroke="${GOLD}" stroke-opacity=".5" stroke-width=".8"/>`
      + range(12).map((i) => { const a = (i * Math.PI) / 6; return `<circle cx="${f1(60 + 41 * Math.cos(a))}" cy="${f1(78 + 41 * Math.sin(a))}" r="1.3" fill="${GOLD}"/>`; }).join('')
      + '<path d="M96 46 Q100 78 96 110 L99 110 Q104 78 99 46Z" fill="#fde68a" filter="url(#BLUR2)"/>'
      + '<g stroke="#fde68a" stroke-width=".7" opacity=".55">' + [-0.9, -0.45, 0, 0.45, 0.9].map((a) => `<line x1="98" y1="78" x2="${f1(98 + 22 * Math.cos(a))}" y2="${f1(78 + 30 * Math.sin(a))}"/>`).join('') + '</g>');
  }
  if (mantle === 3) s.push(`<path d="${mirror([[76, 54], [96, 64], [108, 120], [116, 172], [60, 174]])}" fill="#160f05" stroke="${GOLD}" stroke-opacity=".7" stroke-width=".9"/>`);
  s.push(lookOutline('guildmaster', 'merchant-king'));
  const metal = crown === 0 ? '#6b4f2a' : GOLD;
  s.push(`<path d="M50 30 H70 V36 H50Z" fill="${metal}"/><path d="M49 30 L49 20 L53 27 L56 18 L60 26 L64 18 L67 27 L71 20 L71 30Z" fill="${metal}" stroke="${crown === 0 ? '#3b2a1a' : '#8a6a12'}" stroke-width=".5"${glow(crown >= 2)}/>`);
  const jewels: [number, number, number, string][] = [
    [],
    [[60, 33, 1.6, 'COLOR']],
    [[60, 33, 1.6, 'COLOR'], [54, 33, 1, 'LIGHT'], [66, 33, 1, 'LIGHT']],
    [[60, 33, 1.8, 'COLOR'], [54, 33, 1.1, '#3b82f6'], [66, 33, 1.1, '#3b82f6'], [56, 20.5, 0.9, '#ec4899'], [64, 20.5, 0.9, '#ec4899']],
  ][crown] as [number, number, number, string][];
  s.push(jewels.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${glow(crown === 3)}/>`).join(''));
  if (crown === 3) s.push('<path d="M44 18 Q60 4 76 18" fill="none" stroke="#f3e5ab" stroke-width=".7" opacity=".7" filter="url(#GLOW)"/>');
  s.push('<rect x="53" y="40" width="5" height="1.8" rx=".9" fill="LIGHT" filter="url(#GLOW)"/><rect x="62" y="40" width="5" height="1.8" rx=".9" fill="LIGHT" filter="url(#GLOW)"/>');
  if (mantle === 0) s.push('<path d="M72 50 L60 62 L48 50" fill="none" stroke="COLOR" stroke-opacity=".6" stroke-width=".9"/>');
  else {
    const reach = [0, 80, 90, 94][mantle];
    s.push(`<path d="M72 46 Q${reach - 4} 56 ${reach} 66 Q76 62 60 66 Q44 62 ${120 - reach} 66 Q${124 - reach} 56 48 46" fill="#e5e7eb" opacity=".9"${mantle === 3 ? ` stroke="${GOLD}" stroke-width=".7"` : ''}/>`);
    if (mantle >= 2) s.push('<g fill="#0b0b14">' + ([[40, 60], [50, 58], [70, 58], [80, 60]] as Pt[]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('') + '</g>');
  }
  s.push('<path d="M60 66 L72 158 M60 66 L48 158" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/>');
  const kc = ['#64748b', '#cbd5e1', 'LIGHT', '#fde68a'][vault];
  if (vault >= 2) s.push('<ellipse cx="60" cy="100" rx="12" ry="22" fill="COLOR" opacity=".3" filter="url(#GLOW)"/>');
  s.push(`<circle cx="60" cy="84" r="6" fill="none" stroke="${kc}" stroke-width="2.4"${glow(vault >= 2)}/><path d="M60 90 V120 M60 112 H66 M60 118 H68" stroke="${kc}" stroke-width="2.4"${glow(vault >= 2)}/>`);
  s.push('<path d="M52 92 Q60 88 68 92 L67 98 Q60 95 53 98Z" fill="#14142a" stroke="COLOR" stroke-opacity=".6" stroke-width=".7"/>');
  return s.join('');
}

// ---------------- Wandering Piper · flute / cloak / following ----------------
function piper([flute, cloak, following]: LegendTiers): string {
  const s: string[] = [];
  if (cloak === 3) {
    s.push(`<path d="${mirror([[64, 52], [86, 58], [100, 90], [110, 140], [106, 172], [60, 172]])}" fill="#0b0812" stroke="LIGHT" stroke-opacity=".45" stroke-width=".8"/>`
      + '<path d="M100 96 q14 20 4 44 q-6 14 6 30 M20 96 q-14 20 -4 44 q6 14 -6 30" fill="none" stroke="LIGHT" stroke-width="1" opacity=".55" class="hq-pulse" filter="url(#GLOW)"/>');
  }
  if (following >= 2) {
    const crowd: [number, number, number][] = following === 2
      ? [[10, 168, 7], [24, 172, 6], [100, 170, 7], [113, 166, 6]]
      : [[6, 166, 7], [19, 171, 7], [31, 175, 5], [90, 175, 5], [102, 170, 7], [115, 165, 7]];
    const op = following === 2 ? 0.35 : 0.55;
    for (const [x, y, r] of crowd) {
      s.push(`<path d="M${f1(x - r * 1.5)} ${y + 12} Q${f1(x - r * 1.4)} ${y + 2} ${x} ${y + 1} Q${f1(x + r * 1.4)} ${y + 2} ${f1(x + r * 1.5)} ${y + 12}Z" fill="#06060b" stroke="COLOR" stroke-opacity="${op}" stroke-width=".6"/>`
        + `<circle cx="${x}" cy="${f1(y - r * 0.45)}" r="${f1(r * 0.62)}" fill="#06060b" stroke="COLOR" stroke-opacity="${op}" stroke-width=".6"/>`);
    }
  }
  s.push(lookOutline('bard', 'wandering-piper'));
  s.push('<path d="M60 30 Q68 32 69 44 Q66 54 60 55 Q54 54 51 44 Q52 32 60 30Z" fill="#05050c"/><circle cx="56" cy="43" r="1.3" fill="LIGHT" filter="url(#GLOW)"/><circle cx="64" cy="43" r="1.3" fill="LIGHT" filter="url(#GLOW)"/><path d="M60 56 V120" stroke="COLOR" stroke-opacity=".35" stroke-width=".8"/>');
  if (cloak === 0) {
    for (const [x, y, a] of [[44, 120, -8], [72, 138, 10], [52, 150, 4]]) s.push(`<rect x="${x}" y="${y}" width="7" height="6" transform="rotate(${a} ${x} ${y})" fill="#1f1a24" stroke="#8b7a6a" stroke-width=".5" stroke-dasharray="1 .8"/>`);
  }
  if (cloak >= 1) s.push(`<path d="M73 53 Q60 60 47 53" fill="none" stroke="${cloak >= 2 ? GOLD : 'COLOR'}" stroke-width=".9"/>`);
  if (cloak >= 2) s.push(`<path d="M44 118 q4 -6 8 0 q4 6 8 0 q4 -6 8 0 q4 6 8 0" fill="none" stroke="${GOLD}" stroke-width=".6" opacity=".8"/><path d="M42 150 q5 -5 10 0 q5 5 10 0 q5 -5 10 0 q5 5 10 0" fill="none" stroke="LIGHT" stroke-width=".55" opacity=".6"/>`);
  const [fc, fx2] = ([['#a8875a', 92], ['#cbd5e1', 100], [GOLD, 100], [GOLD, 102]] as [string, number][])[flute];
  const fy2 = 52 - ((fx2 - 58) * 18) / 42;
  s.push(`<path d="M58 52 L${fx2} ${f1(fy2)}" stroke="${fc}" stroke-width="2.6" stroke-linecap="round"${glow(flute === 3)}/>`);
  s.push(range(flute ? 4 : 3).map((i) => `<circle cx="${72 + i * 6}" cy="${f1(52 - ((14 + i * 6) * 18) / 42)}" r=".75" fill="#05050c"/>`).join(''));
  if (flute >= 2) s.push(`<circle cx="${fx2}" cy="${f1(fy2)}" r="1.5" fill="LIGHT" filter="url(#GLOW)"/>`);
  s.push('<path d="M66 54 Q72 52 74 47 L70 45 Q66 49 62 50Z M80 47 Q86 46 86 41 L82 40 Q80 44 77 44Z" fill="url(#SIL)" stroke="LIGHT" stroke-opacity=".6" stroke-width=".6"/>');
  if (following === 0) s.push(`<text x="${fx2 + 4}" y="${f1(fy2 - 4)}" font-size="7" fill="LIGHT" font-family="serif" filter="url(#GLOW)">♪</text>`);
  if (following >= 2) {
    s.push('<g fill="none" stroke="LIGHT" stroke-width=".45" opacity=".7" class="hq-pulse">' + [0, 2.2, 4.4, 6.6, 8.8].map((y) => `<path d="M${fx2} ${f1(fy2 + y - 4)} q14 -14 4 -30 q-10 -14 -36 -8 q-22 6 -30 -6"/>`).join('') + '</g>'
      + '<g fill="#f3e5ab" font-family="serif" font-size="6" filter="url(#GLOW)"><text x="104" y="18">♪</text><text x="76" y="6">♫</text><text x="44" y="10">♪</text></g>');
  }
  const bird = (x: number, y: number, sc: number, spectral: boolean) => {
    const d = `M${x} ${y} q${f1(-4 * sc)} ${f1(-4 * sc)} ${f1(-9 * sc)} ${f1(-2 * sc)} q${f1(4 * sc)} ${f1(1 * sc)} ${f1(6 * sc)} ${f1(4 * sc)} q${f1(-2 * sc)} ${f1(2 * sc)} ${f1(3 * sc)} ${f1(2 * sc)} q${f1(2 * sc)} ${f1(-2 * sc)} ${f1(3 * sc)} ${f1(-2 * sc)} q${f1(2 * sc)} ${f1(-3 * sc)} ${f1(6 * sc)} ${f1(-4 * sc)} q${f1(-5 * sc)} ${f1(-2 * sc)} ${f1(-9 * sc)} ${f1(2 * sc)}Z`;
    return spectral ? `<path d="${d}" fill="LIGHT" opacity=".75" filter="url(#GLOW)"/>` : `<path d="${d}" fill="#06060b" stroke="COLOR" stroke-opacity=".7" stroke-width=".5"/>`;
  };
  if (following === 1) s.push('<g class="hq-bob">' + bird(102, 22, 1.1, false) + bird(110, 46, 0.9, false) + '</g>');
  if (following === 3) s.push('<g class="hq-bob">' + ([[100, 14, 1.1], [112, 30, 0.9], [86, 4, 0.8], [24, 20, 0.9], [14, 40, 0.8]] as [number, number, number][]).map(([x, y, sc]) => bird(x, y, sc, true)).join('') + '</g>');
  return s.join('');
}

export const MORE_RENDERERS: Record<string, (t: LegendTiers) => string> = {
  ronin,
  'dragon-slayer': dragonSlayer,
  'sun-paladin': sunPaladin,
  archmage,
  'staff-ascetic': staffAscetic,
  'merchant-king': merchantKing,
  'wandering-piper': piper,
};
