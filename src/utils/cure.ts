/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Debuff, LedgerEntry, Quest, QuestDifficulty, StatType, TriggerEvent } from '../types';
import { daysBetween, getAutomaticity } from './logic';

// ---------------------------------------------------------
// THE CURE — the pure logic behind Resist, shadow lairs, replacement quests,
// pacts, identity votes and graduation. Everything is derived from data the
// app already keeps (debuffs, trigger events, quests, the ledger).
// ---------------------------------------------------------

// ---- Shadows (bad habits) ------------------------------------------------

/** Shadows beaten for the title "Unshakable". */
export const UNSHAKABLE = 25;
/** XP for riding out an urge (matches the urge-surf in DebuffPanel). */
export const SURF_XP = 50;
/** XP for logging a lost round honestly. */
export const HONEST_XP = 10;

export type ShadowStage = 'Looming' | 'Wavering' | 'Cracked' | 'Fading' | 'Broken';

export interface ShadowRecord {
  wins: number;
  losses: number;
  cleanDays: number;
  /** 1 = full strength, down to 0.08. */
  strength: number;
  stage: ShadowStage;
  /** Urge strength after each of the last 12 rides, oldest first (1–5). */
  recent: number[];
}

const won = (t: TriggerEvent) => t.acted === false;

/** A shadow weakens with every round won (×3) and every clean day. */
export function shadowRecord(d: Debuff, triggers: TriggerEvent[], today: string): ShadowRecord {
  const mine = triggers.filter((t) => t.debuffId === d.id);
  const wins = mine.filter(won).length;
  const losses = mine.length - wins;
  const current = d.stage === 'mapping' ? 0 : Math.max(0, daysBetween(d.cleanSince, today));
  const cleanDays = d.totalCleanDays + current;
  const power = wins * 3 + Math.min(cleanDays, 120);
  const strength = Math.max(0.08, 1 - power / 150);
  const stage: ShadowStage = strength >= 0.8 ? 'Looming' : strength >= 0.6 ? 'Wavering' : strength >= 0.4 ? 'Cracked' : strength >= 0.2 ? 'Fading' : 'Broken';
  const recent = mine
    .filter((t) => won(t) && typeof t.intensityAfter === 'number')
    .slice(-12)
    .map((t) => t.intensityAfter as number);
  return { wins, losses, cleanDays, strength, stage, recent };
}

/** Willpower: every round won against any shadow. */
export const willpower = (triggers: TriggerEvent[]) => triggers.filter(won).length;

// ---- Replacement quests ----------------------------------------------------

export const CUES = ['when I’m bored', 'when I’m stressed', 'after a meal', 'when I’m in bed', 'when I sit at my desk', 'when I pick up my phone'];

export interface Need {
  id: string;
  label: string;
  swaps: { title: string; stat: StatType; min: string }[];
}

/** What the bad habit gives you, and swaps that give a similar reward. */
export const NEEDS: Need[] = [
  { id: 'relief', label: 'Relief from stress', swaps: [
    { title: 'Breathe at the window for a minute', stat: 'spirit', min: 'three slow breaths' },
    { title: 'Stretch for two minutes', stat: 'body', min: 'one long stretch' },
  ] },
  { id: 'stimulation', label: 'A hit of energy', swaps: [
    { title: 'Do 10 push-ups', stat: 'body', min: 'three push-ups' },
    { title: 'Put on one song and move', stat: 'hobby', min: 'thirty seconds of it' },
  ] },
  { id: 'escape', label: 'An escape', swaps: [
    { title: 'Read one page of a book', stat: 'mind', min: 'one paragraph' },
    { title: 'Step outside for five minutes', stat: 'spirit', min: 'open the door and look out' },
  ] },
  { id: 'connection', label: 'Connection', swaps: [
    { title: 'Text a friend', stat: 'spirit', min: 'send one emoji' },
    { title: 'Call someone for five minutes', stat: 'spirit', min: 'a voice note' },
  ] },
  { id: 'reward', label: 'A reward', swaps: [
    { title: 'Make a cup of tea', stat: 'spirit', min: 'a glass of water' },
    { title: 'Finish one tiny task and celebrate it', stat: 'career', min: 'tick one thing off' },
  ] },
  { id: 'rest', label: 'Rest', swaps: [
    { title: 'Lie down, eyes closed, five minutes', stat: 'spirit', min: 'one minute' },
    { title: 'Box breathing for one minute', stat: 'spirit', min: 'four breaths' },
  ] },
];

// ---- Pacts -----------------------------------------------------------------

/** Days since the quest was last done (or the pact last honoured), not counting today. */
export function pactMissedDays(q: Quest, ledger: LedgerEntry[], today: string): number {
  if (!q.pact) return 0;
  const done = ledger
    .filter((e) => e.questId === q.id && e.date <= today && (e.kind === undefined || e.kind === 'full' || e.kind === 'minimum'))
    .map((e) => e.date);
  const since = [q.pact.createdAt, q.pact.paidOn ?? '', ...done].sort().pop()!;
  if (since >= today) return 0;
  return Math.max(0, daysBetween(since, today) - 1);
}

/** A pact is due when its daily quest has been missed as many days in a row as the pact says. */
export function pactDue(q: Quest, ledger: LedgerEntry[], today: string): boolean {
  return !!q.pact && q.active && q.type === 'daily' && pactMissedDays(q, ledger, today) >= q.pact.misses;
}

// ---- Identity votes ----------------------------------------------------------

export const DEFAULT_IDENTITY: Record<StatType, string> = {
  body: 'I am strong',
  mind: 'I am a learner',
  career: 'I am a builder',
  spirit: 'I am at peace',
  hobby: 'I am a maker',
};

export const identityOf = (q: Pick<Quest, 'identity' | 'stat'>) => q.identity?.trim() || DEFAULT_IDENTITY[q.stat];

/** Every completion is a vote for who you are becoming. Most votes first. */
export function identityVotes(quests: Quest[], ledger: LedgerEntry[]): { identity: string; votes: number; stat: StatType }[] {
  const byId = new Map(quests.map((q) => [q.id, q]));
  const tally = new Map<string, { votes: number; stat: StatType }>();
  for (const e of ledger) {
    const k = e.kind ?? 'full';
    if (k !== 'full' && k !== 'minimum') continue;
    const q = byId.get(e.questId);
    if (!q) continue;
    const id = identityOf(q);
    const cur = tally.get(id) ?? { votes: 0, stat: q.stat };
    cur.votes++;
    tally.set(id, cur);
  }
  return [...tally.entries()].map(([identity, v]) => ({ identity, ...v })).sort((a, b) => b.votes - a.votes);
}

// ---- Graduation ----------------------------------------------------------------

/** Automaticity at which a habit graduates (it reaches 100 at ~66 days of daily practice). */
export const GRADUATE_AT = 95;

export function graduationReady(q: Quest, ledger: LedgerEntry[], today: string): boolean {
  return q.active && q.type !== 'milestone' && !q.graduatedOn && getAutomaticity(q, ledger, today) >= GRADUATE_AT;
}

export const nextDifficulty = (d: QuestDifficulty): QuestDifficulty => (d === 'easy' ? 'normal' : 'hard');

/** The trait a graduated quest becomes: the identity, said as a done deal. */
export const traitName = (q: Pick<Quest, 'identity' | 'stat'>) => identityOf(q).replace(/^I am (an? )?/i, '').replace(/^./, (c) => c.toUpperCase());
