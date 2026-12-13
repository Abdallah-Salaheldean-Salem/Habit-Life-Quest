/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { tally, duelWon, duelHistory, liveDuel, vowOpen, VOW_TEXT } from './renown';
import { getDaysAgoStr } from './logic';
import { LedgerEntry, StatType } from '../types';

const TODAY = '2026-11-25'; // a Wednesday; week starts Mon 2026-11-23
const day = (d: string, xp = 10): LedgerEntry => ({ id: Math.random() + '', date: d, questId: 'q', questTitle: 'q', xp, stat: 'mind' as StatType, difficulty: 'normal', type: 'daily', kind: 'full' });
const plus = (d: string, n: number) => getDaysAgoStr(d, -n);

describe('ghost duel', () => {
  it('steady beats last week’s XP; aggressive needs 10% more; defensive needs as many days', () => {
    expect(duelWon({ xp: 101, days: 2 }, { xp: 100, days: 5 })).toBe(true);
    expect(duelWon({ xp: 100, days: 2 }, { xp: 100, days: 5 })).toBe(false);
    expect(duelWon({ xp: 109, days: 2 }, { xp: 100, days: 5 }, 'aggressive')).toBe(false);
    expect(duelWon({ xp: 110, days: 2 }, { xp: 100, days: 5 }, 'aggressive')).toBe(true);
    expect(duelWon({ xp: 10, days: 5 }, { xp: 300, days: 5 }, 'defensive')).toBe(true);
    expect(duelWon({ xp: 0, days: 0 }, { xp: 0, days: 0 })).toBe(false);
    expect(VOW_TEXT.aggressive.lp).toBe(2 * VOW_TEXT.steady.lp);
  });

  it('scores every finished week against the one before; this week never counts yet', () => {
    // Week of 11-09: 3 days × 10. Week of 11-16: 4 days × 10 (win). This week: anything.
    const ledger = [...[0, 1, 2].map((i) => day(plus('2026-11-09', i))), ...[0, 1, 2, 3].map((i) => day(plus('2026-11-16', i))), day(TODAY, 500)];
    const h = duelHistory(ledger, TODAY);
    expect(h.weeks.map((w) => [w.monday, w.won])).toEqual([['2026-11-16', true]]);
    expect(h.lp).toBe(20);
    expect(duelHistory(ledger, TODAY, { '2026-11-16': 'aggressive' }).lp).toBe(40);
  });

  it('the live duel compares with the ghost at the same point of last week', () => {
    const ledger = [day('2026-11-16'), day('2026-11-17'), day('2026-11-20', 50), day('2026-11-23', 15)];
    const l = liveDuel(ledger, TODAY);
    expect(l.dayIndex).toBe(2);
    expect(l.ghost).toEqual(tally(ledger, '2026-11-16', '2026-11-18'));
    expect(l.ghost.xp).toBe(20);
    expect(l.ghostTotal.xp).toBe(70);
    expect(l.leading).toBe(false);
  });

  it('a vow is sworn on Monday or Tuesday only', () => {
    expect(['2026-11-23', '2026-11-24', '2026-11-25'].map(vowOpen)).toEqual([true, true, false]);
  });
});
