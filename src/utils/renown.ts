/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerEntry } from '../types';
import { getMonday, getDaysAgoStr, daysBetween } from './logic';
import type { Vow } from './armory';

// ---------------------------------------------------------
// RENOWN, THE GHOST DUEL AND THE WEEKLY VOW
// The ranked arena, made of real habits: each week you race your own last
// week (your "ghost"). Renown never goes down — a lost duel just earns nothing.
// The Vow, chosen by Tuesday, changes what winning means for that week:
//   Steady (no vow)  beat last week's XP                    +20
//   Aggressive       beat it by 10%                         +40
//   Defensive        show up on as many days as last week   +20
// ---------------------------------------------------------

export const DUEL_LP = 20;

export interface WeekTally {
  xp: number;
  days: number;
}

const plus = (d: string, n: number) => getDaysAgoStr(d, -n);

/** XP and active days from `from` to `to` (inclusive). */
export function tally(ledger: LedgerEntry[], from: string, to: string): WeekTally {
  let xp = 0;
  const days = new Set<string>();
  for (const e of ledger) {
    if (e.date < from || e.date > to) continue;
    xp += e.xp;
    days.add(e.date);
  }
  return { xp, days: days.size };
}

export const VOW_TEXT: Record<'steady' | Vow, { name: string; rule: string; lp: number }> = {
  steady: { name: 'Steady', rule: 'Beat last week’s XP', lp: DUEL_LP },
  aggressive: { name: 'Aggressive', rule: 'Beat last week’s XP by 10%', lp: DUEL_LP * 2 },
  defensive: { name: 'Defensive', rule: 'Show up on as many days as last week', lp: DUEL_LP },
};

export function duelWon(me: WeekTally, ghost: WeekTally, vow?: Vow): boolean {
  if (vow === 'defensive') return me.days > 0 && me.days >= ghost.days;
  // Whole numbers only: 100 × 1.1 is 110.00000000000001 in floating point.
  if (vow === 'aggressive') return me.xp > 0 && me.xp * 10 >= ghost.xp * 11;
  return me.xp > 0 && me.xp > ghost.xp;
}

/** Every finished week since the first one, raced against the week before it. */
export function duelHistory(ledger: LedgerEntry[], today: string, vows: Record<string, Vow> = {}) {
  const thisMonday = getMonday(today);
  const first = ledger.reduce((m, e) => (e.date < m ? e.date : m), today);
  const weeks: { monday: string; won: boolean; lp: number }[] = [];
  for (let m = plus(getMonday(first), 7); m < thisMonday; m = plus(m, 7)) {
    const vow = vows[m];
    const won = duelWon(tally(ledger, m, plus(m, 6)), tally(ledger, plus(m, -7), plus(m, -1)), vow);
    weeks.push({ monday: m, won, lp: won ? VOW_TEXT[vow ?? 'steady'].lp : 0 });
  }
  return { weeks, wins: weeks.filter((w) => w.won).length, lp: weeks.reduce((s, w) => s + w.lp, 0) };
}

/** This week so far against the ghost at the same point of last week. */
export function liveDuel(ledger: LedgerEntry[], today: string, vow?: Vow) {
  const monday = getMonday(today);
  const dayIndex = Math.max(0, Math.min(6, daysBetween(monday, today)));
  const me = tally(ledger, monday, today);
  const ghost = tally(ledger, plus(monday, -7), plus(monday, -7 + dayIndex));
  const ghostTotal = tally(ledger, plus(monday, -7), plus(monday, -1));
  return { monday, dayIndex, me, ghost, ghostTotal, leading: duelWon(me, ghost, vow) };
}

/** A Vow can be sworn on Monday or Tuesday only, so it's a plan, not a hindsight pick. */
export const vowOpen = (today: string) => daysBetween(getMonday(today), today) <= 1;
