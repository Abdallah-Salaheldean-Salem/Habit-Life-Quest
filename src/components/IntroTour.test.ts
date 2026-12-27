/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { tourSteps } from './IntroTour';

describe('intro tour', () => {
  it('greets the hero, starts with logging, and stays short', () => {
    const steps = tourSteps('Layla', 'monk');
    expect(steps[0].title).toBe('Welcome, Layla the Monk');
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    expect(steps.length).toBeLessThanOrEqual(16);
    const ids = steps.map((s) => s.id);
    // Quests first (where the player acts), then Character, then Growth and Resist.
    for (const t of ['tab-quests', 'tab-character', 'tab-growth']) expect(ids).toContain(t);
    expect(ids.indexOf('tab-quests')).toBeLessThan(ids.indexOf('tab-character'));
    expect(ids.indexOf('tab-character')).toBeLessThan(ids.indexOf('tab-growth'));
    expect(ids.indexOf('views')).toBe(ids.indexOf('tab-quests') + 1);
    for (const t of ['[data-tour="quest-views"]', '#journey-card', '#pacts', '#renown-card', '#resist-fab, #resist-btn', '[data-tour="sync"]', '[data-tour="reminders"]'])
      expect(steps.map((s) => s.target)).toContain(t);
    expect(steps.every((s) => s.section)).toBe(true);
    expect(steps.at(-1)!.id).toBe('go');
  });
});
