/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ---------------------------------------------------------
// SHADOW FORMS — the horror-manga scene each shadow wears. Each is a still
// (reduced motion) and a short muted loop. Files live in /public/shadows.
// A shadow keeps the form its player picked; until then it gets one from
// its name, so the same shadow always looks the same.
// `graphic` forms carry blood and distorted faces, and are labelled so.
// ---------------------------------------------------------

export interface ShadowScene {
  id: string;
  name: string;
  graphic?: boolean;
}

export const SHADOW_SCENES: ShadowScene[] = [
  { id: 'kitchen', name: 'The Starveling' },
  { id: 'closet', name: 'The Doorway Wraith' },
  { id: 'landing', name: 'The One Below the Bulb' },
  { id: 'last-train', name: 'The Faceless Passenger' },
  { id: 'watcher', name: 'The Hundred-Eyed' },
  { id: 'neighbour', name: 'The Grinning Crawler' },
  { id: 'stairs', name: 'The Rib-Spider' },
  { id: 'coat', name: 'The Coat of Eyes' },
  { id: 'sky', name: 'The Sky That Hungers' },
  { id: 'orderly', name: 'The Hollow Doctor', graphic: true },
  { id: 'unmasked', name: 'The Skinless Grin', graphic: true },
];

/** Forms that were merged into another: the walking and lunging doctor are now one loop. */
const MERGED: Record<string, string> = { ward: 'orderly' };

export const sceneById = (id: string | null | undefined) => {
  const key = id ? MERGED[id] ?? id : id;
  return SHADOW_SCENES.find((s) => s.id === key) ?? null;
};
export const sceneStill = (id: string) => `/shadows/${id}.webp`;
export const sceneLoop = (id: string) => `/shadows/${id}.mp4`;

/** The form a shadow wears: the one picked, else a steady one from its name (never a graphic one). */
export function sceneFor(shadow: { name: string; scene?: string }): ShadowScene {
  const picked = sceneById(shadow.scene);
  if (picked) return picked;
  const calm = SHADOW_SCENES.filter((s) => !s.graphic);
  let h = 0;
  for (const ch of shadow.name.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return calm[h % calm.length];
}
