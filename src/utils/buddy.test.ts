/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { cleanHero, cleanState, buddyShowedUp } from './buddy';

describe('buddy', () => {
  it('keeps only a well-formed hero from the other device', () => {
    expect(cleanHero({ cls: 'warrior', look: 'ronin', tiers: [1, 2, 1], fire: 3, gear: { weapon: { id: 'iron-broadsword', tier: 1 }, cloak: { id: '<x>', tier: 1 }, charm: { id: 'travel-sash', tier: 9 } }, aura: '#94a3b8', extra: 'nope' }))
      .toEqual({ cls: 'warrior', look: 'ronin', tiers: [1, 2, 1], fire: 3, gear: { weapon: { id: 'iron-broadsword', tier: 1 } }, aura: '#94a3b8' });
    expect(cleanHero({ cls: 'wizard' })).toBeNull();
    expect(cleanHero({ cls: 'monk', tiers: [1, 2], fire: 99, aura: 'red; background:url(x)' })).toEqual({ cls: 'monk' });
    expect(cleanHero(null)).toBeNull();
  });

  it('reads the server state safely', () => {
    const s = cleanState({ me: 'layla#4821', buddy: { pair: 'p', character_id: 'kenji#1093', name: '', hero: { cls: 'warrior' }, day: '2026-12-14', showed_up: true, streak: 11, cheered_me: true, i_cheered: false }, outgoing: null, incoming: [{ id: 'r1', character_id: 'sam#5555' }] })!;
    expect(s.buddy!.name).toBe('kenji'); // no name published yet: the ID's name part
    expect(s.incoming).toEqual([{ id: 'r1', character_id: 'sam#5555' }]);
    expect(buddyShowedUp(s.buddy!, '2026-12-14')).toBe(true);
    expect(buddyShowedUp(s.buddy!, '2026-12-15')).toBe(false); // yesterday's check-in isn't today's
    expect(cleanState(null)).toBeNull();
    expect(cleanState({ buddy: null, incoming: 'x' })).toEqual({ me: '', buddy: null, outgoing: null, incoming: [] });
  });
});
