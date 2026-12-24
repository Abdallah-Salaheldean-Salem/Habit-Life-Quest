import { describe, it, expect } from 'vitest';
import {
  showsFocus, startRun, pauseRun, resumeRun, remainingMs, elapsedMinutes, formatClock, nextBlockNumber,
  breakMinutes, focusMinutesOn, formatMinutes, breakIdea, makeSession, SET_RESET_MS,
} from './focus';
import { Quest } from '../types';

const q = (over: Partial<Quest>): Quest => ({
  id: 'q', title: 'Quest', stat: 'mind', difficulty: 'easy', type: 'daily', target: 1, active: true, createdAt: '2026-01-01', ...over,
});

describe('focus timer', () => {
  it('shows Focus on study-like quests by default, and lets a quest opt in or out', () => {
    expect(showsFocus(q({ stat: 'mind' }))).toBe(true);
    expect(showsFocus(q({ stat: 'body' }))).toBe(false);
    expect(showsFocus(q({ stat: 'body', focusMinutes: 15 }))).toBe(true);
    expect(showsFocus(q({ stat: 'mind', focusMinutes: 0 }))).toBe(false);
  });

  it('counts down, pauses without losing time, and resumes', () => {
    const t0 = 1_000_000;
    const run = startRun({ minutes: 25, block: 1, title: 'Read' }, t0);
    expect(remainingMs(run, t0)).toBe(25 * 60_000);
    const paused = pauseRun(run, t0 + 10 * 60_000);
    // Time stands still while paused.
    expect(remainingMs(paused, t0 + 60 * 60_000)).toBe(15 * 60_000);
    const resumed = resumeRun(paused, t0 + 60 * 60_000);
    expect(remainingMs(resumed, t0 + 65 * 60_000)).toBe(10 * 60_000);
    expect(elapsedMinutes(resumed, t0 + 65 * 60_000)).toBe(15);
    expect(remainingMs(resumed, t0 + 999 * 60_000)).toBe(0);
  });

  it('formats the clock and minutes', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00');
    expect(formatClock(61_500)).toBe('01:02');
    expect(formatMinutes(50)).toBe('50 min');
    expect(formatMinutes(125)).toBe('2h 5m');
    expect(formatMinutes(120)).toBe('2h');
  });

  it('numbers blocks in sets of four, starting over after a long gap', () => {
    const now = 5_000_000;
    expect(nextBlockNumber(null, now)).toBe(1);
    expect(nextBlockNumber({ block: 1, at: now - 60_000 }, now)).toBe(2);
    expect(nextBlockNumber({ block: 4, at: now - 60_000 }, now)).toBe(1);
    expect(nextBlockNumber({ block: 2, at: now - SET_RESET_MS - 1 }, now)).toBe(1);
    expect(breakMinutes(1)).toBe(5);
    expect(breakMinutes(4)).toBe(15);
  });

  it('adds up a day of focus', () => {
    const s = [
      makeSession({ date: '2026-12-23', minutes: 25, planned: 25 }),
      makeSession({ date: '2026-12-23', minutes: 12.4, planned: 25, questId: 'q' }),
      makeSession({ date: '2026-12-22', minutes: 50, planned: 50 }),
    ];
    expect(focusMinutesOn(s, '2026-12-23')).toBe(37);
    expect(s[1].questId).toBe('q');
    expect('questId' in s[0]).toBe(false);
  });

  it('suggests a break that points at an open body quest', () => {
    const quests = [q({ id: 'w', title: 'Drink 2–3L water', stat: 'body' }), q({ id: 'm', title: 'Read 10 pages' })];
    expect(breakIdea(quests, () => false)).toEqual({ text: 'Stand up and fill your water.', questTitle: 'Drink 2–3L water' });
    expect(breakIdea(quests, (id) => id === 'w').questTitle).toBeUndefined();
  });
});
