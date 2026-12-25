/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { tourSteps } from './IntroTour';

describe('intro tour', () => {
  it('greets the hero by name and class, then walks every part of the app', () => {
    const steps = tourSteps('Layla', 'monk');
    expect(steps[0].title).toBe('Welcome, Layla the Monk');
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    expect(steps.map((s) => s.tab).filter(Boolean)).toEqual(expect.arrayContaining(['character', 'quests', 'growth']));
    // Every tab, each opened by pointing at the tab itself, then the tools that live everywhere.
    const ids = steps.map((s) => s.id);
    for (const t of ['tab-character', 'tab-quests', 'tab-growth']) expect(ids).toContain(t);
    expect(ids.indexOf('tab-character')).toBeLessThan(ids.indexOf('tab-quests'));
    expect(ids.indexOf('tab-quests')).toBeLessThan(ids.indexOf('tab-growth'));
    for (const t of ['[data-testid="hero-banner"], #character-panel', '#legend-card', '#armory', '#renown-card', '#chronicle-panel', '#journey-card', '[data-tour="quest-views"]', '[data-tour="dawn"]', '[data-tour="campfire"]', '#shadow-lairs', '#debuffs-panel', '#traits-panel', '#resist-fab, #resist-btn', '[data-tour="sync"]', '[data-tour="reminders"]'])
      expect(steps.map((s) => s.target)).toContain(t);
    expect(steps.every((s) => s.section)).toBe(true);
    expect(steps.at(-1)!.id).toBe('go');
  });
});
