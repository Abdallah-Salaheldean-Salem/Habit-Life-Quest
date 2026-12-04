/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Nudge } from '../../supabase/functions/hq-push/messages';
import { JOURNEY, JourneyState } from './journey';
import { LegendProgress, LegendStats, Track } from './legends';

// ---------------------------------------------------------
// "ALMOST UNLOCKED" — the one line a reminder can use to name a concrete
// reward. Worked out here (where the legends live) and stored in the cloud
// save; the push server only phrases and sends it (see hq-push/messages.ts).
// ---------------------------------------------------------

/** XP needed to reach a stat rank (inverse of logic.getStatRank). */
export function xpForRank(rank: number): number {
  let xp = 0;
  let cost = 100;
  for (let r = 0; r < rank; r++) {
    xp += cost;
    cost += 50;
  }
  return xp;
}

const STAT = (s: string) => s[0].toUpperCase() + s.slice(1);
const plural = (n: number, one: string, many = `${one}s`) => `${n} more ${n === 1 ? one : many}`;

/** How close an upgrade is to its next piece (0–1) and the line that says so. */
export function trackNudge(track: Track, tier: number, value: number, next: number, stats: LegendStats): { near: number; line: string } {
  const piece = track.names[tier + 1];
  const prev = tier === 0 ? 0 : track.steps[tier - 1];
  const m = track.metric;
  if (m.kind === 'rank') {
    const xp = stats.statXp[m.stat];
    const from = xpForRank(prev);
    const to = xpForRank(next);
    const near = Math.max(0, Math.min(1, (xp - from) / (to - from)));
    return { near, line: `${Math.max(1, to - xp)} ${STAT(m.stat)} XP to ${piece}` };
  }
  const near = Math.max(0, Math.min(1, (value - prev) / (next - prev)));
  const gap = Math.max(1, next - value);
  switch (m.kind) {
    case 'quests':
      return { near, line: `${plural(gap, `${STAT(m.stat)} quest`)} to ${piece}` };
    case 'streak':
      return { near, line: `A ${next}-day streak unlocks ${piece}` };
    case 'perfectWeeks':
      return { near, line: `${plural(gap, 'perfect week')} to ${piece}` };
    case 'reflections':
      return { near, line: `${plural(gap, 'Campfire reflection')} to ${piece}` };
    case 'dawn':
      return { near, line: `${plural(gap, 'Dawn Ritual step')} to ${piece}` };
  }
}

/**
 * The nudge to sync: a new player's next Starting Fire step, otherwise the
 * legend piece closest to unlocking. Null when there is nothing to chase.
 */
export function buildNudge(journey: JourneyState | null, legend: LegendProgress | null, stats: LegendStats | null): Nudge | null {
  if (journey && journey.show && journey.step < JOURNEY.length) {
    const s = JOURNEY[journey.step];
    return {
      line: `Day ${journey.step + 1} of your Starting Fire: ${s.title}`,
      detail: `One quest today earns it: ${s.reward.charAt(0).toLowerCase()}${s.reward.slice(1)}.`,
      near: 1,
      journey: true,
    };
  }
  if (!legend || !stats) return null;
  let best: Nudge | null = null;
  for (const t of legend.tracks) {
    if (t.next === null) continue;
    const n = trackNudge(t.track, t.tier, t.value, t.next, stats);
    if (!best || n.near > best.near) best = { line: n.line, near: Math.round(n.near * 100) / 100 };
  }
  return best;
}
