/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerEntry, Quest } from '../types';
import { daysBetween } from './logic';
import { Legend, LegendProgress, legendProgress, legendStats } from './legends';

// ---------------------------------------------------------
// THE STARTING FIRE — a new player's first-week journey.
// Five steps, counted in days logged (not calendar days), so a missed day
// slows it down but never fails it. Like legends, it is derived from the
// ledger, so it needs no saved state and syncs for free.
// ---------------------------------------------------------

export interface JourneyStep {
  id: 'flint' | 'ember' | 'flame' | 'glimpse' | 'oath';
  title: string;
  task: string;
  reward: string;
  tip: string;
}

export const JOURNEY: JourneyStep[] = [
  {
    id: 'flint',
    title: 'Strike the flint',
    task: 'Log your first quest',
    reward: 'The title Kindler',
    tip: 'Start smaller than feels worthy. A habit you do on a bad day beats a perfect one you skip.',
  },
  {
    id: 'ember',
    title: 'The Ember',
    task: 'Come back and log on a second day',
    reward: 'A fire at your hero’s feet',
    tip: 'Day two is where most journeys end. Showing up today matters more than how much you do.',
  },
  {
    id: 'flame',
    title: 'Feed the fire',
    task: 'Log on a third day',
    reward: 'The ember grows into a flame',
    tip: 'Rough day? Log the minimum version. It still counts, and it keeps the fire alive.',
  },
  {
    id: 'glimpse',
    title: 'A glimpse',
    task: 'Log on a fourth day',
    reward: 'A look at the legend piece you’re about to earn',
    tip: 'Tie each quest to something you already do: “after coffee”, “when I sit at my desk”.',
  },
  {
    id: 'oath',
    title: 'The Oath',
    task: 'Log on a fifth day',
    reward: 'Your first legend piece, and the title Firekeeper',
    tip: 'Missed a day? Your streak shield covers it. The fire is lit. Now it’s yours to keep.',
  },
];

/** How long a new player has to finish before the journey quietly retires. */
export const JOURNEY_WINDOW_DAYS = 30;

export interface JourneyState {
  /** Steps completed, 0–5. */
  step: number;
  /** The days that counted, oldest first (at most five). */
  days: string[];
  /** The day the Oath was sworn, once it has been. */
  oathDate: string | null;
  /** Fire at the hero’s feet: 0 none, 1 ember, 2 flame. */
  fire: 0 | 1 | 2;
  /** Whether to show the journey card today. */
  show: boolean;
}

const counts = (e: LedgerEntry) => {
  const k = e.kind ?? 'full';
  return k === 'full' || k === 'minimum' || k === 'reflection';
};

export function journeyState(ledger: LedgerEntry[], today: string): JourneyState {
  const days = [...new Set(ledger.filter((e) => e.date <= today && counts(e)).map((e) => e.date))].sort().slice(0, 5);
  const step = days.length;
  const oathDate = step === 5 ? days[4] : null;
  const fire = step >= 3 ? 2 : step >= 2 ? 1 : 0;
  const show =
    step === 0 ||
    (step < 5 && daysBetween(days[0], today) <= JOURNEY_WINDOW_DAYS) ||
    (oathDate !== null && daysBetween(oathDate, today) <= 1 && daysBetween(days[0], today) <= JOURNEY_WINDOW_DAYS);
  return { step, days, oathDate, fire, show };
}

/**
 * The legend upgrade the Oath grants: whichever upgrade was closest to its
 * first piece on the day the Oath was sworn. Fixed from then on, so it never
 * moves to another upgrade later.
 */
export function oathTrack(legend: Legend, ledger: LedgerEntry[], quests: Quest[], journey: JourneyState): number | null {
  if (!journey.oathDate) return null;
  const date = journey.oathDate;
  return closestTrack(legendProgress(legend, legendStats(ledger.filter((e) => e.date <= date), date, quests)));
}

/** The upgrade nearest its first piece (what the Oath would grant today). */
export function closestTrack(p: LegendProgress): number {
  let best = 0;
  let bestRatio = -1;
  p.tracks.forEach((t, i) => {
    const r = t.value / t.track.steps[0];
    if (r > bestRatio) {
      best = i;
      bestRatio = r;
    }
  });
  return best;
}
