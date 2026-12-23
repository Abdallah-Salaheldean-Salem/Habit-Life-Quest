/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { buildNudge, xpForRank } from './nudge';
import { journeyState } from './journey';
import { legendFor, legendProgress, legendStats } from './legends';
import { getStatRank, getDaysAgoStr } from './logic';
import { buildMessage, cleanNudge, NUDGE_NEAR } from '../../supabase/functions/hq-push/messages';
import { buildCloudSave } from './saveState';
import { LedgerEntry, StatType } from '../types';

const TODAY = '2026-11-24';
const e = (date: string, over: Partial<LedgerEntry> = {}): LedgerEntry => ({
  id: `${date}-${Math.random()}`, date, questId: 'q', questTitle: 'q', xp: 10, stat: 'mind' as StatType, difficulty: 'normal', type: 'daily', kind: 'full', ...over,
});
const ago = (n: number) => getDaysAgoStr(TODAY, n);
const run = (n: number, over: Partial<LedgerEntry> = {}) => Array.from({ length: n }, (_, i) => e(ago(i + 1), over));

describe('almost-unlocked nudge', () => {
  it('xpForRank inverts getStatRank', () => {
    for (const r of [0, 1, 2, 3, 6, 10]) {
      expect(getStatRank(xpForRank(r))).toBe(r);
      if (r > 0) expect(getStatRank(xpForRank(r) - 1)).toBe(r - 1);
    }
  });

  it('a new player is nudged toward the next Starting Fire step', () => {
    const n = buildNudge(journeyState(run(1), TODAY), null, null)!;
    expect(n).toMatchObject({ journey: true, near: 1 });
    expect(n.line).toBe('Day 2 of your Starting Fire: The Ember');
    expect(n.detail).toMatch(/a fire at your hero’s feet/);
  });

  it('otherwise names the legend piece closest to unlocking', () => {
    const tome = legendFor('tome-keeper')!; // runes: 25 Mind quests
    const ledger = run(22, { xp: 1 }); // 22 of 25 quests, little XP, a 22-day streak
    const stats = legendStats(ledger, TODAY);
    const n = buildNudge(journeyState(run(60), TODAY), legendProgress(tome, stats), stats)!;
    expect(n.journey).toBeFalsy();
    expect(n.line).toMatch(/3 more Mind quests to /);
    expect(n.near).toBeGreaterThanOrEqual(NUDGE_NEAR);
  });

  it('phrases rank goals as XP to go', () => {
    const ronin = legendFor('ronin')!; // blade: Body rank 3, 7-day streak helm, perfect weeks armour
    const ledger = [e(ago(40), { stat: 'body', xp: 400 })];
    const stats = legendStats(ledger, TODAY);
    const n = buildNudge(null, legendProgress(ronin, stats), stats)!;
    expect(n.line).toBe(`${xpForRank(3) - 400} Body XP to Plain Katana`.replace('Plain Katana', ronin.tracks[2].names[1]));
  });
});

describe('the reminder uses the nudge', () => {
  const save = (nudge: unknown, ledger = run(3)) => ({ userClass: 'monk', ledger, quests: [], nudge });

  it('names a close legend piece in the daily reminder', () => {
    const m = buildMessage('daily', save({ line: '2 more Dawn Ritual steps to Golden Sun', near: 0.9 }), TODAY)!;
    expect(m.title).toBe('✦ 2 more Dawn Ritual steps to Golden Sun');
    expect(m.body).toMatch(/3-day streak alive and gets you closer/);
    expect(m.url).toBe('/?view=legend');
  });

  it('ignores a far-off piece and falls back to the usual reminder', () => {
    expect(buildMessage('daily', save({ line: 'far', near: 0.2 }), TODAY)!.title).toMatch(/Day 4 is waiting/);
  });

  it('always names a Starting Fire step', () => {
    const m = buildMessage('daily', save({ line: 'Day 2 of your Starting Fire: The Ember', detail: 'One quest today earns it.', near: 1, journey: true }, run(1)), TODAY)!;
    expect(m).toMatchObject({ title: '🔥 Day 2 of your Starting Fire: The Ember', body: 'One quest today earns it.' });
  });

  it('stays quiet once you have logged today, and a welcome-back still wins', () => {
    expect(buildMessage('daily', save({ line: 'x', near: 1 }, [e(TODAY)]), TODAY)).toBeNull();
    expect(buildMessage('daily', save({ line: 'x', near: 1 }, [e(ago(6))]), TODAY)!.title).toMatch(/waited/);
  });

  it('rejects junk', () => {
    expect(cleanNudge({ line: 'x'.repeat(200), near: 1 })).toBeNull();
    expect(cleanNudge({ line: 'ok', near: 'NaN' })).toBeNull();
    expect(cleanNudge(null)).toBeNull();
    expect(cleanNudge({ line: 'ok', near: 7 })!.near).toBe(1);
  });

  it('only the cloud save carries the nudge', () => {
    const fields = { userName: 'a', userClass: 'monk', quests: [], ledger: [], frictionItems: [], debuffs: [], triggerEvents: [], traitGoals: [], customPaths: [], focusSessions: [], deletedIds: [], liveClock: true, debuffLocalOnly: false, currentMockDate: TODAY, hasCreatedCharacter: true };
    expect(buildCloudSave({ ...fields, nudge: { line: 'x', near: 1 } }).nudge).toEqual({ line: 'x', near: 1 });
    expect('nudge' in buildCloudSave(fields)).toBe(false);
  });
});
