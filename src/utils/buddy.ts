/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ---------------------------------------------------------
// THE BUDDY — one friend, linked by Character ID (see migrations/0004).
// Each sees the other's hero, whether they showed up today, and their day
// streak; nothing else. One cheer a day, delivered as a push by hq-push.
// ---------------------------------------------------------

import { supabase } from './supabase';
import { CLASSES, UserClass } from '../types';
import type { HeroGear } from '../components/ClassHero';
import type { LegendTiers } from './legends';
import type { Slot } from '../data/armory';

/** Exactly what a buddy may see of your hero. */
export interface BuddyHero {
  cls: UserClass;
  look?: string | null;
  tiers?: LegendTiers | null;
  fire?: number;
  gear?: HeroGear | null;
  aura?: string | null;
}

export interface Buddy {
  pair: string;
  character_id: string;
  name: string;
  hero: BuddyHero | null;
  day: string | null;
  showed_up: boolean;
  streak: number;
  cheered_me: boolean;
  i_cheered: boolean;
}

export interface BuddyState {
  me: string;
  buddy: Buddy | null;
  outgoing: { id: string; character_id: string } | null;
  incoming: { id: string; character_id: string }[];
}

const SLOTS: Slot[] = ['weapon', 'finish', 'cloak', 'charm', 'relic', 'mood'];
const int = (v: unknown, lo: number, hi: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null);
const id = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);

/** A buddy's hero comes from someone else's device: keep only well-formed fields. */
export function cleanHero(v: unknown): BuddyHero | null {
  const h = v as Record<string, unknown> | null;
  if (!h || typeof h !== 'object' || typeof h.cls !== 'string' || !(h.cls in CLASSES)) return null;
  const out: BuddyHero = { cls: h.cls as UserClass };
  if (id(h.look)) out.look = h.look as string;
  if (Array.isArray(h.tiers) && h.tiers.length === 3 && h.tiers.every((t) => int(t, 0, 3) !== null)) out.tiers = h.tiers as LegendTiers;
  const fire = int(h.fire, 0, 5);
  if (fire !== null) out.fire = fire;
  if (h.gear && typeof h.gear === 'object') {
    const gear: HeroGear = {};
    for (const s of SLOTS) {
      const g = (h.gear as Record<string, { id?: unknown; tier?: unknown }>)[s];
      const gid = id(g?.id);
      const tier = int(g?.tier, 0, 3);
      if (gid && tier !== null) gear[s] = { id: gid, tier };
    }
    out.gear = gear;
  }
  if (typeof h.aura === 'string' && /^#[0-9a-f]{3,8}$/i.test(h.aura)) out.aura = h.aura;
  return out;
}

export function cleanState(v: unknown): BuddyState | null {
  const s = v as Record<string, any> | null;
  if (!s || typeof s !== 'object') return null;
  const b = s.buddy;
  return {
    me: typeof s.me === 'string' ? s.me : '',
    buddy: b && typeof b === 'object'
      ? {
          pair: String(b.pair ?? ''),
          character_id: String(b.character_id ?? ''),
          name: typeof b.name === 'string' && b.name.trim() ? b.name.trim().slice(0, 40) : String(b.character_id ?? 'Your buddy').split('#')[0],
          hero: cleanHero(b.hero),
          day: typeof b.day === 'string' ? b.day : null,
          showed_up: b.showed_up === true,
          streak: int(b.streak, 0, 100000) ?? 0,
          cheered_me: b.cheered_me === true,
          i_cheered: b.i_cheered === true,
        }
      : null,
    outgoing: s.outgoing?.id ? { id: String(s.outgoing.id), character_id: String(s.outgoing.character_id ?? '') } : null,
    incoming: Array.isArray(s.incoming) ? s.incoming.filter((r: any) => r?.id).map((r: any) => ({ id: String(r.id), character_id: String(r.character_id ?? '') })) : [],
  };
}

/** Whether the buddy showed up on *my* today (days are each player's local date; close enough for a nudge). */
export const buddyShowedUp = (b: Buddy, today: string) => b.showed_up && b.day === today;

export const REQUEST_TEXT: Record<string, string> = {
  sent: 'Request sent. It shows on their Character tab.',
  linked: 'You are buddies now.',
  not_found: 'No character with that ID. Check the spelling, like kenji#1093.',
  self: "That's your own ID.",
  you_have_buddy: 'You already have a buddy. End that first.',
  they_have_buddy: 'They already have a buddy.',
  already_sent: 'Already sent. Waiting for them to accept.',
  declined: 'Request declined.',
};

const rpc = async <T>(fn: string, args: Record<string, unknown> = {}): Promise<T> => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
};

export const buddyApi = {
  state: async (day: string) => cleanState(await rpc('hq_buddy_state', { p_day: day })),
  publish: (p: { name: string; hero: BuddyHero; day: string; showedUp: boolean; streak: number }) =>
    rpc<void>('hq_buddy_publish', { p_name: p.name, p_hero: p.hero, p_day: p.day, p_showed_up: p.showedUp, p_streak: p.streak }),
  request: (characterId: string) => rpc<string>('hq_buddy_request', { p_character_id: characterId.trim() }),
  respond: (pairId: string, accept: boolean) => rpc<string>('hq_buddy_respond', { p_id: pairId, p_accept: accept }),
  remove: (pairId: string) => rpc<void>('hq_buddy_remove', { p_id: pairId }),
  /** Record today's cheer, then ask hq-push to deliver it. Returns ok | already | no_buddy. */
  cheer: async (day: string) => {
    const res = await rpc<string>('hq_buddy_cheer', { p_day: day });
    if (res === 'ok') await supabase.functions.invoke('hq-push', { body: { action: 'cheer' } }).catch(() => undefined);
    return res;
  },
};
