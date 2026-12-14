/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ---------------------------------------------------------
// SHADOW SCENES — opt-in horror-manga art a player can give one of their
// shadows. Each scene is a still (lair card, reduced motion) and a short
// muted loop (the Resist fight). Files live in /public/shadows.
// `graphic` scenes carry stains and distorted faces, and are labelled so.
// ---------------------------------------------------------

export interface ShadowScene {
  id: string;
  name: string;
  blurb: string;
  graphic?: boolean;
}

export const SHADOW_SCENES: ShadowScene[] = [
  { id: 'kitchen', name: 'The Night Kitchen', blurb: 'Waiting by the fridge for the late-night snack.' },
  { id: 'closet', name: 'The Closet', blurb: 'Steps out when the room goes quiet and the screen is still on.' },
  { id: 'landing', name: 'The Landing', blurb: 'At the bottom of the stairs, under the only bulb.' },
  { id: 'last-train', name: 'The Last Train', blurb: 'Faceless on the platform, between you and home.' },
  { id: 'watcher', name: 'The Watcher', blurb: 'Taller than the trees. Every eye open.' },
  { id: 'neighbour', name: 'The Neighbour', blurb: 'Crawls the apartment corridor, grinning.' },
  { id: 'stairs', name: 'The Stairs', blurb: 'Coming down the stairs on all fours.' },
  { id: 'orderly', name: 'The Orderly', blurb: 'Walks the ward. Its eyes are on its back.', graphic: true },
  { id: 'ward', name: 'The Ward', blurb: 'Lunges from the hospital corridor.', graphic: true },
  { id: 'unmasked', name: 'The Neighbour, Unmasked', blurb: 'What the grinning thing really is.', graphic: true },
];

export const sceneById = (id: string | null | undefined) => SHADOW_SCENES.find((s) => s.id === id) ?? null;
export const sceneStill = (id: string) => `/shadows/${id}.webp`;
export const sceneLoop = (id: string) => `/shadows/${id}.mp4`;
