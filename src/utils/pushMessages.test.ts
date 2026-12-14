/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { buildMessage, dueKinds, cleanPrefs, shields, streakOf, levelOf, localNow, addDays, summarize, weekSummary, MAX_PER_DAY } from '../../supabase/functions/hq-push/messages';
import { computeShields, shieldedStreak } from './shields';
import { getLevelAndProgress } from './logic';

const TODAY = '2026-11-21'; // a Saturday
const entry = (date: string, over: Record<string, unknown> = {}) => ({ id: `e-${date}-${Math.random()}`, date, questId: 'q1', questTitle: 'Read', xp: 10, stat: 'mind', kind: 'full', ...over });
const daysBack = (n: number[]) => n.map((k) => entry(addDays(TODAY, -k)));

describe('push reminder timing', () => {
  const prefs = cleanPrefs({ dawn: '07:30', daily: '19:00', campfire: '21:30', junk: '1', extra: 'x' });

  it('accepts only valid HH:MM times', () => {
    expect(cleanPrefs({ dawn: '7:30', daily: '25:00', campfire: '21:05' })).toEqual({ dawn: null, daily: null, campfire: '21:05', weekly: null });
  });

  it('is due once the time is reached, not before, and not hours late', () => {
    expect(dueKinds(prefs, '07:29', TODAY, {})).toEqual([]);
    expect(dueKinds(prefs, '07:30', TODAY, {})).toEqual(['dawn']);
    expect(dueKinds(prefs, '10:31', TODAY, {})).toEqual([]); // > 3h late → skipped
  });

  it('sends each kind once a day', () => {
    expect(dueKinds(prefs, '07:45', TODAY, { dawn: TODAY })).toEqual([]);
    expect(dueKinds(prefs, '07:45', TODAY, { dawn: addDays(TODAY, -1) })).toEqual(['dawn']);
  });

  it(`never sends more than ${MAX_PER_DAY} a day`, () => {
    expect(dueKinds(prefs, '21:40', TODAY, { dawn: TODAY, daily: TODAY })).toEqual([]);
    expect(dueKinds(cleanPrefs({ daily: '21:00', campfire: '21:00', dawn: '21:00' }), '21:10', TODAY, {})).toHaveLength(MAX_PER_DAY);
  });

  it('reads local time in the device timezone', () => {
    const at = new Date('2026-11-21T23:30:00Z');
    expect(localNow('Africa/Cairo', at)).toEqual({ date: '2026-11-22', hhmm: '01:30' });
    expect(localNow('Not/AZone', at)).toEqual({ date: '2026-11-21', hhmm: '23:30' });
  });
});

describe('server streak + shields match the app', () => {
  it('on 300 random histories', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let run = 0; run < 300; run++) {
      const active = new Set<string>();
      const density = rand();
      for (let k = 0; k < 70; k++) if (rand() < density) active.add(addDays(TODAY, -k));
      const app = computeShields(active, TODAY);
      const srv = shields(active, TODAY);
      expect(srv.bank).toBe(app.bank);
      expect([...srv.covered].sort()).toEqual([...app.shieldedDates].sort());
      expect(streakOf(new Set([...active, ...srv.covered]), TODAY)).toBe(shieldedStreak(active, app.shieldedDates, TODAY));
    }
  });

  it('levels match the app', () => {
    for (const xp of [0, 99, 100, 225, 1000, 5432]) {
      const app = getLevelAndProgress(xp);
      expect(levelOf(xp)).toEqual({ level: app.level, toNext: app.nextLevelCost - app.currentXp });
    }
  });
});

describe('push reminder wording', () => {
  const save = (ledger: unknown[], over: Record<string, unknown> = {}) => ({ userClass: 'scholar', quests: [], ledger, ...over });

  it('daily: streak nudge with the next day number, silent once you have logged', () => {
    const s = save(daysBack([1, 2, 3, 4]));
    expect(buildMessage('daily', s, TODAY)).toMatchObject({ title: '🔥 Day 5 is waiting', body: expect.stringContaining('4-day streak') });
    expect(buildMessage('daily', save([...daysBack([1, 2]), entry(TODAY)]), TODAY)).toBeNull();
  });

  it('daily: mentions a banked shield', () => {
    // Mon 2026-11-09 .. Sun 2026-11-15 perfect week, then active through yesterday.
    const s = save(daysBack([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
    expect(summarize(s, TODAY).shieldBank).toBe(1);
    expect(buildMessage('daily', s, TODAY)!.body).toContain('🛡');
  });

  it('comeback after 3+ days away is warm, with no streak talk', () => {
    const m = buildMessage('daily', save(daysBack([5, 6, 7])), TODAY)!;
    expect(m.title).toBe('Your Scholar waited');
    expect(m.body).toContain('5 days away');
    expect(m.body).toContain('no penalty');
  });

  it('campfire: reports XP today, silent after reflecting', () => {
    expect(buildMessage('campfire', save([entry(TODAY, { xp: 35 })]), TODAY)!.body).toContain('+35 XP today');
    expect(buildMessage('campfire', save([entry(TODAY, { kind: 'reflection' })]), TODAY)).toBeNull();
  });

  it('dawn: silent once every dawn quest is done today', () => {
    const quests = [{ id: 'd1', type: 'daily', phase: 'dawn', active: true }, { id: 'd2', type: 'daily', phase: 'dawn', active: true }];
    expect(buildMessage('dawn', save([entry(TODAY, { questId: 'd1' })], { quests }), TODAY)).not.toBeNull();
    expect(buildMessage('dawn', save([entry(TODAY, { questId: 'd1' }), entry(TODAY, { questId: 'd2' })], { quests }), TODAY)).toBeNull();
  });

  it('a brand-new character gets a gentle message, and a bad save never throws', () => {
    expect(buildMessage('daily', save([]), TODAY)!.title).toBe('Your quests are waiting');
    expect(() => buildMessage('daily', null, TODAY)).not.toThrow();
    expect(() => buildMessage('campfire', { ledger: 'nope' }, TODAY)).not.toThrow();
  });
});

describe('weekly recap push', () => {
  const SUNDAY = '2026-11-22';
  const prefs = cleanPrefs({ daily: '18:00', campfire: '18:00', dawn: '18:00', weekly: '18:00' });

  it('goes out on Sundays only, on top of the daily cap', () => {
    expect(dueKinds(prefs, '18:05', SUNDAY, {})).toEqual(['dawn', 'daily', 'weekly']);
    expect(dueKinds(prefs, '18:05', TODAY, {})).not.toContain('weekly'); // Saturday
    expect(dueKinds(prefs, '18:05', SUNDAY, { dawn: SUNDAY, daily: SUNDAY })).toEqual(['weekly']);
    expect(dueKinds(prefs, '18:05', SUNDAY, { weekly: SUNDAY, dawn: SUNDAY, daily: SUNDAY })).toEqual([]);
  });

  it('sums up the week and opens the recap; silent for an empty week', () => {
    const ledger = [
      entry('2026-11-10', { xp: 40 }), // last week
      entry('2026-11-16', { xp: 30 }), entry('2026-11-18', { xp: 50, stat: 'body' }), entry('2026-11-18', { xp: 5, kind: 'reflection', stat: 'spirit' }),
    ];
    const m = buildMessage('weekly', { userClass: 'monk', ledger, quests: [] }, SUNDAY)!;
    expect(m.title).toBe('📜 Your week in review');
    expect(m.body).toContain('+85 XP (+113% on last week)');
    expect(m.body).toContain('2/7 days');
    expect(m.body).toContain('best: Wednesday (+55)');
    expect(m.body).toContain('Body led the week.');
    expect(m.body).toContain('1 Campfire win.');
    expect(m.url).toBe('/?view=recap');
    expect(buildMessage('weekly', { ledger: [entry('2026-11-10')] }, SUNDAY)).toBeNull();
  });

  it('never says a week was worse', () => {
    const ledger = [entry('2026-11-10', { xp: 500 }), entry('2026-11-16', { xp: 10 })];
    expect(buildMessage('weekly', { ledger }, SUNDAY)!.body).not.toMatch(/%/);
  });

  it('matches the recap card on 200 random weeks', async () => {
    const { weekRecap } = await import('./weeklyRecap');
    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const stats = ['body', 'mind', 'career', 'spirit', 'hobby'];
    for (let run = 0; run < 200; run++) {
      const ledger = Array.from({ length: Math.floor(rand() * 25) }, () =>
        entry(addDays(SUNDAY, -Math.floor(rand() * 16)), { xp: Math.floor(rand() * 60), stat: stats[Math.floor(rand() * 5)], kind: rand() < 0.15 ? 'reflection' : 'full' }),
      );
      const srv = weekSummary({ ledger }, SUNDAY);
      const app = weekRecap(ledger as never, SUNDAY, SUNDAY);
      expect(srv).toMatchObject({ totalXp: app.totalXp, prevTotalXp: app.prevTotalXp, activeDays: app.activeDays, best: app.best, topStat: app.topStat, wins: app.wins.length });
    }
  });
});

import { buildCheer } from '../../supabase/functions/hq-push/messages';

describe('buddy cheer push', () => {
  const today = '2026-12-14';
  it('names the buddy and nudges by streak, without pronouns', () => {
    expect(buildCheer('Kenji', { day: '2026-12-13', showed_up: true, streak: 6 }, today)).toEqual({
      title: 'Kenji cheered you on 🔥', body: 'One small quest keeps your 6-day streak going.', tag: 'hq-cheer-2026-12-14',
    });
    expect(buildCheer('Kenji', { day: today, showed_up: true, streak: 6 }, today).body).toBe('You already showed up today. Keep it going.');
    expect(buildCheer('Kenji', { day: today, showed_up: false, streak: 0 }, today).body).toBe('One small quest today is all it takes.');
  });
  it('falls back safely on a missing or odd name and status', () => {
    expect(buildCheer('', null, today).title).toBe('Your buddy cheered you on 🔥');
    expect(buildCheer('x'.repeat(80), null, today).title).toBe('Your buddy cheered you on 🔥');
    expect(buildCheer(42, { streak: -3 }, today).body).toBe('One small quest today is all it takes.');
  });
});
