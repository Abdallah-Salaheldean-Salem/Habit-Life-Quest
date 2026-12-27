/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { journeyState, oathTrack, JOURNEY } from './journey';
import { legendFor, legendProgress, legendStats } from './legends';
import { getDaysAgoStr } from './logic';
import { LedgerEntry, StatType } from '../types';

const TODAY = '2026-11-24';
const e = (date: string, over: Partial<LedgerEntry> = {}): LedgerEntry => ({
  id: `${date}-${Math.random()}`, date, questId: 'q', questTitle: 'q', xp: 10, stat: 'mind' as StatType, difficulty: 'normal', type: 'daily', kind: 'full', ...over,
});
const ago = (n: number) => getDaysAgoStr(TODAY, n);

describe('the starting fire', () => {
  it('has five steps, each with a task, reward and tip', () => {
    expect(JOURNEY.map((s) => s.id)).toEqual(['flint', 'ember', 'flame', 'glimpse', 'oath']);
    for (const s of JOURNEY) expect(s.task && s.reward && s.tip).toBeTruthy();
  });

  it('a brand-new player sees step one and no fire', () => {
    expect(journeyState([], TODAY)).toMatchObject({ step: 0, fire: 0, show: true, oathDate: null });
  });

  it('counts days logged, not entries or calendar days; a gap never fails it', () => {
    const ledger = [e(ago(9)), e(ago(9)), e(ago(6)), e(ago(2), { kind: 'minimum' }), e(ago(1), { kind: 'friction' })];
    const j = journeyState(ledger, TODAY);
    expect(j.step).toBe(3);
    expect(j.fire).toBe(2);
    expect(j.show).toBe(true);
  });

  it('the ember arrives on day two', () => {
    expect(journeyState([e(ago(1)), e(TODAY)], TODAY).fire).toBe(1);
  });

  it('the fifth day finishes the Starting Fire; the card lingers a day, then retires', () => {
    const ledger = [4, 3, 2, 1, 0].map((n) => e(ago(n)));
    const j = journeyState(ledger, TODAY);
    expect(j).toMatchObject({ step: 5, oathDate: TODAY, show: true });
    expect(journeyState(ledger, getDaysAgoStr(TODAY, -2)).show).toBe(false);
  });

  it('veterans never see it', () => {
    const ledger = Array.from({ length: 60 }, (_, i) => e(ago(i)));
    expect(journeyState(ledger, TODAY).show).toBe(false);
    expect(journeyState([e(ago(50)), e(ago(40))], TODAY).show).toBe(false);
  });

  it('the Oath grants the closest upgrade its first piece, and it stays fixed', () => {
    const sage = legendFor('floating-sage')!; // beads (Spirit rank 3) / markings (10 reflections) / rising (7-day streak)
    const ledger = [4, 3, 2, 1, 0].map((n) => e(ago(n), { stat: 'spirit' }));
    const j = journeyState(ledger, TODAY);
    const track = oathTrack(sage, ledger, [], j);
    expect(track).toBe(2); // 5 of a 7-day streak is the closest
    const p = legendProgress(sage, legendStats(ledger, TODAY), track);
    expect(p.tiers[2]).toBe(1);
    expect(legendProgress(sage, legendStats(ledger, TODAY)).tiers[2]).toBe(0);
    // Later reflections don't move the grant.
    const later = [...ledger, ...Array.from({ length: 9 }, () => e(getDaysAgoStr(TODAY, -1), { kind: 'reflection' }))];
    expect(oathTrack(sage, later, [], journeyState(later, getDaysAgoStr(TODAY, -1)))).toBe(2);
  });
});
