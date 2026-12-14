/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerEntry, Quest } from '../types';
import { ARMORY, ALL_ARMORY, SETS, ArmoryItem, Boons, Slot, Unlock, itemById } from '../data/armory';

// ---------------------------------------------------------
// ARMORY LOGIC — what's unlocked (from real habits), what's equipped, how far
// each equipped piece has been tempered, and the Boons it all adds up to.
// ---------------------------------------------------------

export interface ArmoryState {
  equipped: Partial<Record<Slot, string>>;
  /** The day each slot's current item was equipped (tempering counts from then). */
  since: Partial<Record<Slot, string>>;
  /** Weekly Vows, by the Monday of their week (see utils/renown). */
  vows?: Record<string, Vow>;
  /** Looks whose legend was finished (Chapter IV) — their Relics are yours. */
  relics?: string[];
}

export type Vow = 'aggressive' | 'defensive';

export const EMPTY_ARMORY: ArmoryState = { equipped: {}, since: {} };

const SLOT_IDS: Slot[] = ['weapon', 'finish', 'cloak', 'charm', 'relic', 'mood'];
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Accept only known items in their own slot; anything else from a save is dropped. */
export function cleanArmory(v: unknown): ArmoryState {
  const out: ArmoryState = { equipped: {}, since: {} };
  const src = (v ?? {}) as { equipped?: Record<string, unknown>; since?: Record<string, unknown>; vows?: Record<string, unknown>; relics?: unknown };
  const vows = Object.entries(src.vows ?? {}).filter(([k, x]) => isDate(k) && (x === 'aggressive' || x === 'defensive'));
  if (vows.length) out.vows = Object.fromEntries(vows) as Record<string, Vow>;
  const relics = Array.isArray(src.relics) ? src.relics.filter((x): x is string => typeof x === 'string' && !!itemById(`relic-${x}`)) : [];
  if (relics.length) out.relics = [...new Set(relics)];
  for (const s of SLOT_IDS) {
    const id = src.equipped?.[s];
    const item = typeof id === 'string' ? itemById(id) : null;
    if (item && item.slot === s) {
      out.equipped[s] = item.id;
      const d = src.since?.[s];
      if (isDate(d)) out.since[s] = d;
    }
  }
  return out;
}

// ---- What the player has done (all derived elsewhere from the ledger) ----

export interface ArmoryProgress {
  shadows: number;
  mastered: number;
  perfectWeeks: number;
  perfectDays: number;
  level: number;
  streak: number;
  reflections: number;
  renown: number;
  journey: boolean;
  legend: boolean;
  fire: number;
  duels: number;
  /** Pieces earned, not counting light moods and relics. */
  collection: number;
  relics: string[];
}

/** Pieces that count toward the full collection (Voidwalker). */
export const COLLECTIBLE = ARMORY.filter((i) => i.slot !== 'mood');

export function unlockValue(u: Unlock, p: ArmoryProgress): { have: number; need: number } {
  switch (u.kind) {
    case 'start':
      return { have: 1, need: 1 };
    case 'journey':
      return { have: p.journey ? 1 : 0, need: 1 };
    case 'legend':
      return { have: p.legend ? 1 : 0, need: 1 };
    case 'relic':
      return { have: p.relics.includes(u.lookId) ? 1 : 0, need: 1 };
    case 'collection':
      return { have: p.collection, need: COLLECTIBLE.length };
    default:
      return { have: p[u.kind], need: u.n };
  }
}

export const isUnlocked = (item: ArmoryItem, p: ArmoryProgress) => {
  const { have, need } = unlockValue(item.unlock, p);
  return have >= need;
};

export function unlockLabel(u: Unlock): string {
  switch (u.kind) {
    case 'start': return 'Starting gear';
    case 'journey': return 'Complete the Starting Fire';
    case 'legend': return 'Finish your hero’s legend (Chapter IV)';
    case 'shadows': return u.n === 1 ? 'Beat your first shadow with Resist' : `Beat ${u.n} shadows with Resist`;
    case 'mastered': return u.n === 1 ? 'Master your first skill' : `Master ${u.n} skills`;
    case 'perfectWeeks': return u.n === 1 ? 'Finish a perfect week' : `Finish ${u.n} perfect weeks`;
    case 'perfectDays': return `${u.n} perfect days (every daily done)`;
    case 'level': return `Reach Level ${u.n}`;
    case 'streak': return `A ${u.n}-day streak`;
    case 'reflections': return `${u.n} Campfire reflections`;
    case 'renown': return `Renown ${u.n} (${rankFor(u.n).name})`;
    case 'fire': return 'Grow the Starting Fire into a brazier (30 days logged)';
    case 'duels': return `Win ${u.n} Ghost Duels`;
    case 'collection': return 'Earn every piece in the Armory';
    case 'relic': return 'Finish this hero’s legend while playing them';
  }
}

// ---- Perfect days and Renown ----

const counts = (e: LedgerEntry) => e.kind === undefined || e.kind === 'full' || e.kind === 'minimum';

/** Days on which every daily quest that existed that day was done (full or minimum). */
export function perfectDays(quests: Quest[], ledger: LedgerEntry[], today: string): number {
  const dailies = quests.filter((q) => q.type === 'daily' && q.active);
  if (!dailies.length) return 0;
  const byDay = new Map<string, Set<string>>();
  for (const e of ledger) {
    if (e.date > today || !counts(e)) continue;
    if (!byDay.has(e.date)) byDay.set(e.date, new Set());
    byDay.get(e.date)!.add(e.questId);
  }
  let n = 0;
  for (const [day, done] of byDay) {
    const due = dailies.filter((q) => q.createdAt <= day);
    if (due.length && due.every((q) => done.has(q.id))) n++;
  }
  return n;
}

export const RANKS = [
  { name: 'Bronze', at: 0 },
  { name: 'Silver', at: 100 },
  { name: 'Gold', at: 250 },
  { name: 'Platinum', at: 450 },
  { name: 'Obsidian', at: 700 },
  { name: 'Grandmaster', at: 1000 },
];
export const rankFor = (lp: number) => [...RANKS].reverse().find((r) => lp >= r.at)!;

/** Renown never goes down: +5 per active day, +10 per perfect day, +extra (e.g. Ghost Duel wins). */
export const renownOf = (activeDays: number, perfect: number, extra = 0) => activeDays * 5 + perfect * 10 + extra;

// ---- Tempering ----

export const TEMPER_STEPS = [10, 30, 75] as const;

/** Fitting quests done since the piece was equipped → its tier (0–3). */
export function temper(item: ArmoryItem, since: string | undefined, ledger: LedgerEntry[], today: string): { tier: number; count: number; next: number | null } {
  if (!since) return { tier: 0, count: 0, next: TEMPER_STEPS[0] };
  const count = ledger.filter((e) => e.date >= since && e.date <= today && e.stat === item.stat && counts(e)).length;
  const tier = TEMPER_STEPS.filter((s) => count >= s).length;
  return { tier, count, next: tier < 3 ? TEMPER_STEPS[tier] : null };
}

export const TEMPER_NAMES = ['Untempered', 'Tempered', 'Awakened', 'Legendary'];

// ---- Boons ----

const TEMPER_MULT = [1, 1.25, 1.5, 2];

export function boonsOf(state: ArmoryState, tiers: Partial<Record<Slot, number>>): Required<Boons> {
  const out = { might: 0, fortune: 0, ward: 0, resolve: 0 };
  for (const s of SLOT_IDS) {
    const item = itemById(state.equipped[s]);
    if (!item) continue;
    const m = TEMPER_MULT[tiers[s] ?? 0];
    for (const k of Object.keys(out) as (keyof Boons)[]) out[k] += Math.round((item.boons[k] ?? 0) * m);
  }
  return out;
}

/** Fortune is a % chance of a critical success, capped so it stays a surprise. */
export const CRIT_CAP = 25;
export const CRIT_FACTOR = 1.5;

/** Deterministic per entry id, so a re-render or sync never re-rolls it. */
export function isCrit(entryId: string, fortune: number): boolean {
  if (fortune <= 0) return false;
  let h = 2166136261;
  for (let i = 0; i < entryId.length; i++) h = Math.imul(h ^ entryId.charCodeAt(i), 16777619);
  return (h >>> 0) % 100 < Math.min(fortune, CRIT_CAP);
}

/** Ward adds this % to the XP for beating a shadow. */
export const wardBonus = (base: number, ward: number) => Math.round(base * (1 + ward / 100));

/** Might adds this % to the XP of a hard quest, capped like Fortune. */
export const MIGHT_CAP = 25;
/** Resolve: each point adds this % to the first quest after a missed day, up to the cap. */
export const RESOLVE_STEP = 5;
export const RESOLVE_CAP = 50;

const dayBefore = (d: string) => {
  const t = new Date(d + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() - 1);
  return t.toISOString().slice(0, 10);
};

/** The first quest of today, after a day with none, by a player who had shown up before. */
export function isComeback(ledger: LedgerEntry[], today: string): boolean {
  const yesterday = dayBefore(today);
  let before = false;
  for (const e of ledger) {
    if (!counts(e)) continue;
    if (e.date === today || e.date === yesterday) return false;
    if (e.date < yesterday) before = true;
  }
  return before;
}

export interface BoonHit {
  xp: number;
  crit: boolean;
  might: number;
  comeback: number;
}

/**
 * All four boons on one logged quest, in a fixed order so the result never
 * depends on rounding luck: Might (hard quests), then Resolve (comeback),
 * then a Fortune crit on top. `ledger` is the history before this entry.
 */
export function applyBoons(
  entry: { id: string; xp: number },
  difficulty: Quest['difficulty'],
  ledger: LedgerEntry[],
  today: string,
  boons: Required<Boons>,
): BoonHit {
  const might = difficulty === 'hard' ? Math.min(boons.might, MIGHT_CAP) : 0;
  const comeback = boons.resolve > 0 && isComeback(ledger, today) ? Math.min(boons.resolve * RESOLVE_STEP, RESOLVE_CAP) : 0;
  const crit = isCrit(entry.id, boons.fortune);
  let xp = Math.round(entry.xp * (1 + (might + comeback) / 100));
  if (crit) xp = Math.round(xp * CRIT_FACTOR);
  return { xp, crit, might, comeback };
}

// ---- The Starting Fire, grown ----

export type FireLevel = 0 | 1 | 2 | 3 | 4 | 5;
export const FIRE_NAMES = ['', 'Ember', 'Flame', 'Brazier', 'Golden Forge', 'Eternal Flame'];
export const FIRE_STEPS = [2, 3, 30, 100, 365];

/** By total days logged, so it never goes out. */
export function fireLevel(ledger: LedgerEntry[], today: string): FireLevel {
  const days = new Set(ledger.filter((e) => e.date <= today && (counts(e) || e.kind === 'reflection')).map((e) => e.date)).size;
  return FIRE_STEPS.filter((s) => days >= s).length as FireLevel;
}

export const ALL_ITEMS = ALL_ARMORY;

/** How many collectible pieces are open (for Voidwalker). */
export const collectionCount = (p: Omit<ArmoryProgress, 'collection'>) => COLLECTIBLE.filter((i) => isUnlocked(i, { ...p, collection: 0 })).length;

/** The set whose three pieces are all worn, if any. */
export const activeSet = (st: ArmoryState) => SETS.find((set) => set.items.every((id) => Object.values(st.equipped).includes(id))) ?? null;
