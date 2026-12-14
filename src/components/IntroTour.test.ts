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
    expect(steps.map((s) => s.target).filter(Boolean)).toEqual([
      '#character-panel', '#journey-card', '#quest-log-card', '#shadow-lairs', '#resist-fab', '#legend-card', '[data-tour="sync"]',
    ]);
    expect(steps.at(-1)!.id).toBe('go');
  });
});
