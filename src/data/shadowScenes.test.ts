/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'fs';
import { join } from 'path';
import { SHADOW_SCENES, sceneById, sceneFor, sceneLoop, sceneStill } from './shadowScenes';

describe('shadow scenes', () => {
  it('twelve unique scenes, each with a still and a loop that stay small', () => {
    expect(SHADOW_SCENES).toHaveLength(12);
    expect(new Set(SHADOW_SCENES.map((s) => s.id)).size).toBe(12);
    for (const s of SHADOW_SCENES) {
      for (const url of [sceneStill(s.id), sceneLoop(s.id)]) {
        const file = join(__dirname, '../../public', url);
        expect(existsSync(file), url).toBe(true);
        expect(statSync(file).size, url).toBeLessThan(600_000);
      }
    }
  });

  it('graphic scenes are labelled; unknown ids are not scenes', () => {
    expect(SHADOW_SCENES.filter((s) => s.graphic).map((s) => s.id)).toEqual(['orderly', 'ward', 'unmasked']);
    expect(sceneById('nope')).toBeNull();
    expect(sceneById(undefined)).toBeNull();
  });

  it('every shadow has a form: the picked one, else a steady non-graphic one from its name', () => {
    expect(sceneFor({ name: 'Scrolling', scene: 'ward' }).id).toBe('ward');
    const a = sceneFor({ name: 'Scrolling' });
    expect(a.graphic).toBeFalsy();
    expect(sceneFor({ name: '  scrolling ' }).id).toBe(a.id);
    expect(sceneFor({ name: 'Scrolling', scene: 'nope' }).id).toBe(a.id);
    const ids = new Set(['Sugar', 'Scrolling', 'Snoozing', 'Smoking', 'Gaming', 'Porn', 'Late nights'].map((n) => sceneFor({ name: n }).id));
    expect(ids.size).toBeGreaterThan(2);
  });
});
