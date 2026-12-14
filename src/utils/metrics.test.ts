/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { canTrack, pingKey, shouldSend } from './metrics';

describe('retention counts', () => {
  it('only from a real site, in real time, and when the player has not turned it off', () => {
    const base = { on: true, live: true, host: 'habit-life-quest.vercel.app', dev: false };
    expect(canTrack(base)).toBe(true);
    expect(canTrack({ ...base, on: false })).toBe(false);
    expect(canTrack({ ...base, live: false })).toBe(false); // time-travel tester
    expect(canTrack({ ...base, host: 'localhost' })).toBe(false);
    expect(canTrack({ ...base, host: '127.0.0.1' })).toBe(false);
    expect(canTrack({ ...base, host: 'localhost', dev: true })).toBe(true);
  });

  it('sends once per change: a new day, a new quest count, or signing in', () => {
    const p = { day: '2026-12-14', logs: 2, signedIn: false };
    expect(shouldSend(p, null)).toBe(true);
    expect(shouldSend(p, pingKey(p))).toBe(false);
    expect(shouldSend({ ...p, logs: 3 }, pingKey(p))).toBe(true);
    expect(shouldSend({ ...p, day: '2026-12-15' }, pingKey(p))).toBe(true);
    expect(shouldSend({ ...p, signedIn: true }, pingKey(p))).toBe(true);
  });
});
