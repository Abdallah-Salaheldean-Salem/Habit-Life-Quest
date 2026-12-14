/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'fs';
import { join } from 'path';
import { SHADOW_SCENES, sceneById, sceneLoop, sceneStill } from './shadowScenes';

describe('shadow scenes', () => {
  it('ten unique scenes, each with a still and a loop that stay small', () => {
    expect(SHADOW_SCENES).toHaveLength(10);
    expect(new Set(SHADOW_SCENES.map((s) => s.id)).size).toBe(10);
    for (const s of SHADOW_SCENES) {
      for (const url of [sceneStill(s.id), sceneLoop(s.id)]) {
        const file = join(__dirname, '../../public', url);
        expect(existsSync(file), url).toBe(true);
        expect(statSync(file).size, url).toBeLessThan(600_000);
      }
    }
  });

  it('graphic scenes are labelled; unknown ids fall back to the classic shadow', () => {
    expect(SHADOW_SCENES.filter((s) => s.graphic).map((s) => s.id)).toEqual(['orderly', 'ward', 'unmasked']);
    expect(sceneById('nope')).toBeNull();
    expect(sceneById(undefined)).toBeNull();
  });
});
