/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { STARTERS, ownQuest } from './QuickIntro';
import { CLASSES } from '../types';

describe('quick intro', () => {
  it('offers tiny, distinct, ready-to-log daily quests with a never-zero version', () => {
    expect(new Set(STARTERS.map((q) => q.title)).size).toBe(STARTERS.length);
    for (const q of STARTERS) {
      expect(q).toMatchObject({ type: 'daily', difficulty: 'easy', target: 1 });
      expect(q.intention?.minVersion).toBeTruthy();
    }
  });
  it("a player's own quest is trimmed, daily and easy, and counts toward their class bonus", () => {
    const q = ownQuest('  Stretch for a minute  ', 'bard');
    expect(q).toMatchObject({ title: 'Stretch for a minute', stat: CLASSES.bard.bonusStat, type: 'daily', difficulty: 'easy' });
    expect(ownQuest('x'.repeat(90), 'monk').title).toHaveLength(60);
  });
});
