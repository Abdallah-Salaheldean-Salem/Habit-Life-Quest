/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FocusSession, Quest, StatType } from '../types';
import { uid } from './id';

/**
 * Focus — a Pomodoro timer that feeds the quests you already track.
 *
 * Coach, not a slot machine: a block earns no XP of its own (the quest's
 * normal XP comes from logging the quest), there is no focus streak or quota,
 * and stopping early keeps the minutes instead of "breaking" anything.
 */

/** Block lengths offered, in minutes. */
export const FOCUS_LENGTHS = [10, 15, 25, 50] as const;
export const DEFAULT_FOCUS_MINUTES = 25;
/** Blocks in a set; the break after the last one is the long one. */
export const BLOCKS_PER_SET = 4;
export const SHORT_BREAK = 5;
export const LONG_BREAK = 15;
/** A set starts over after this long without a block. */
export const SET_RESET_MS = 45 * 60_000;

/** Stats whose quests usually take a stretch of time, so show Focus by default. */
const FOCUS_STATS: StatType[] = ['mind', 'career', 'hobby'];

/** Whether a quest shows the Focus button. A quest can turn it on or off. */
export function showsFocus(q: { stat: StatType; focusMinutes?: number }): boolean {
  if (q.focusMinutes === 0) return false;
  return q.focusMinutes != null || FOCUS_STATS.includes(q.stat);
}

/** The timer that is running (or paused) right now. Kept on this device only. */
export interface FocusRun {
  mode: 'focus' | 'break';
  /** Length of this block or break, in minutes. */
  minutes: number;
  /** When it ends (epoch ms); null while paused. */
  endsAt: number | null;
  /** Time left while paused (ms); null while running. */
  pausedLeft: number | null;
  /** Which block of the set this is (1–BLOCKS_PER_SET). */
  block: number;
  questId?: string;
  /** Shown while the timer runs; kept in case the quest is renamed or removed. */
  title: string;
}

/** Milliseconds left on a run. */
export function remainingMs(run: FocusRun, now: number): number {
  if (run.pausedLeft != null) return Math.max(0, run.pausedLeft);
  return Math.max(0, (run.endsAt ?? now) - now);
}

/** Whole minutes focused so far (rounded down). */
export function elapsedMinutes(run: FocusRun, now: number): number {
  return Math.floor((run.minutes * 60_000 - remainingMs(run, now)) / 60_000);
}

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function startRun(o: { minutes: number; block: number; questId?: string; title: string; mode?: 'focus' | 'break' }, now: number): FocusRun {
  return { mode: o.mode ?? 'focus', minutes: o.minutes, endsAt: now + o.minutes * 60_000, pausedLeft: null, block: o.block, questId: o.questId, title: o.title };
}

export function pauseRun(run: FocusRun, now: number): FocusRun {
  if (run.pausedLeft != null) return run;
  return { ...run, endsAt: null, pausedLeft: remainingMs(run, now) };
}

export function resumeRun(run: FocusRun, now: number): FocusRun {
  if (run.pausedLeft == null) return run;
  return { ...run, endsAt: now + run.pausedLeft, pausedLeft: null };
}

/** The block number for a new block, given the last finished block. */
export function nextBlockNumber(last: { block: number; at: number } | null, now: number): number {
  if (!last || now - last.at > SET_RESET_MS || last.block >= BLOCKS_PER_SET) return 1;
  return last.block + 1;
}

/** Break length after a given block: the long one closes a set. */
export function breakMinutes(block: number): number {
  return block >= BLOCKS_PER_SET ? LONG_BREAK : SHORT_BREAK;
}

export function makeSession(o: { date: string; minutes: number; planned: number; questId?: string }): FocusSession {
  return { id: uid('focus'), date: o.date, minutes: Math.max(0, Math.round(o.minutes)), planned: o.planned, ...(o.questId ? { questId: o.questId } : {}) };
}

/** Minutes focused on a given day. */
export function focusMinutesOn(sessions: FocusSession[], date: string): number {
  return sessions.reduce((sum, f) => sum + (f.date === date ? f.minutes : 0), 0);
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/**
 * One small thing for the break. Points at a body quest still open today
 * (water, a walk, a stretch) when there is one; otherwise a plain suggestion.
 */
export function breakIdea(quests: Quest[], loggedToday: (id: string) => boolean): { text: string; questTitle?: string } {
  const match = quests.find((q) => q.active && q.stat === 'body' && /water|drink|walk|stretch|mobility|step/i.test(q.title) && !loggedToday(q.id));
  if (match) {
    const water = /water|drink/i.test(match.title);
    return { text: water ? 'Stand up and fill your water.' : 'Stand up and move a little.', questTitle: match.title };
  }
  return { text: 'Stand up, stretch, and look at something far away.' };
}

// ---- Persistence of the running timer (this device only) ----

const RUN_KEY = 'habitquest:focus-run';
const LAST_KEY = 'habitquest:focus-last';

function isRun(x: unknown): x is FocusRun {
  const r = x as FocusRun;
  return !!r && (r.mode === 'focus' || r.mode === 'break') && typeof r.minutes === 'number' && typeof r.block === 'number' && typeof r.title === 'string'
    && (typeof r.endsAt === 'number' || typeof r.pausedLeft === 'number');
}

export function loadRun(): FocusRun | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return isRun(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveRun(run: FocusRun | null): void {
  try {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
    else localStorage.removeItem(RUN_KEY);
  } catch { /* private mode: the timer still works until a reload */ }
}

export function loadLastBlock(): { block: number; at: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    return v && typeof v.block === 'number' && typeof v.at === 'number' ? v : null;
  } catch {
    return null;
  }
}

export function saveLastBlock(block: number, at: number): void {
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ block, at })); } catch { /* fine */ }
}
